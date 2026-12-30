using System.Globalization;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using Microsoft.Data.Sqlite;
using Microsoft.AspNetCore.Http.Features;

namespace CoffeeNet.Api;

public static class PaintingBusinessEndpoints
{
    public static void MapPaintingBusiness(this WebApplication app)
    {
        static async Task<IResult> Handle(HttpContext context, PaintingStore store)
        {
            try
            {
                JsonObject input = new();
                if (context.Request.Method is "POST" or "PATCH")
                {
                    var size = context.Features.Get<IHttpMaxRequestBodySizeFeature>();
                    if (size is { IsReadOnly: false }) size.MaxRequestBodySize = 60_000_000;
                    if (!context.Request.HasJsonContentType()) return Results.Json(new { error = "Send this request as JSON." }, statusCode: 415);
                    input = await context.Request.ReadFromJsonAsync<JsonObject>() ?? throw new PaintingProblem(400, "The request must contain an object.");
                }
                context.Response.Headers.CacheControl = "no-store";
                context.Response.Headers["Referrer-Policy"] = "no-referrer";
                return store.Handle(context.Request.Method, context.Request.Path.Value!["/api/painting".Length..], input, context.Request.Query["token"].ToString());
            }
            catch (PaintingProblem error) { return Results.Json(new { error = error.Message, conflicts = error.Conflicts }, statusCode: error.Status); }
            catch (JsonException) { return Results.Json(new { error = "The request could not be read." }, statusCode: 400); }
            catch (BadHttpRequestException error) { return Results.Json(new { error = error.StatusCode == 413 ? "The upload is too large. Choose up to eight images under 5 MB each." : "The request could not be read." }, statusCode: error.StatusCode); }
        }
        app.MapGet("/api/painting/site", Handle).RequireRateLimiting("painting-read");
        app.MapGet("/api/painting/track/{token}", Handle).RequireRateLimiting("painting-read");
        app.MapMethods("/api/painting/track/{token}/review", ["POST", "PATCH"], Handle).RequireRateLimiting("public");
        app.MapGet("/api/painting/photos/{id}", Handle);
        app.MapGet("/api/painting/media/{id}", Handle);
        app.MapPost("/api/painting/enquiries", Handle).RequireRateLimiting("public");
        app.MapPost("/api/painting/contact", Handle).RequireRateLimiting("public");
        app.MapMethods("/api/painting/admin/{**route}", ["GET", "POST", "PATCH", "DELETE"], Handle).RequireAuthorization("PaintingAccess").RequireRateLimiting("admin");
    }
}

public sealed class PaintingProblem(int status, string message, JsonArray? conflicts = null) : Exception(message)
{
    public int Status { get; } = status;
    public JsonArray? Conflicts { get; } = conflicts;
}

/// <summary>Painting records share CoffeeNet's database and owner identity. Media stays outside the public web root.</summary>
public sealed partial class PaintingStore
{
    public static readonly string[] Stages = ["Request Received", "Under Review", "Quote Prepared or Sent", "Quote Accepted", "Job Scheduled", "Work in Progress", "Completed"];
    private readonly string connectionString;
    private readonly object gate = new();
    public PaintingStore(string directory)
    {
        connectionString = new SqliteConnectionStringBuilder { DataSource = Path.Combine(directory, "coffeenet.db"), DefaultTimeout = 15 }.ToString();
        using var db = Open(); using var command = db.CreateCommand();
        command.CommandText = """
            CREATE TABLE IF NOT EXISTS painting_records(kind TEXT NOT NULL,id TEXT NOT NULL,body TEXT NOT NULL,PRIMARY KEY(kind,id));
            CREATE TABLE IF NOT EXISTS painting_media(id TEXT PRIMARY KEY,name TEXT NOT NULL,mime TEXT NOT NULL,data BLOB NOT NULL);
            CREATE TABLE IF NOT EXISTS painting_email_outbox(enquiry_id TEXT PRIMARY KEY,created_at TEXT NOT NULL,attempts INTEGER NOT NULL DEFAULT 0,next_attempt_at TEXT NOT NULL,sent_at TEXT,last_error TEXT);
            CREATE INDEX IF NOT EXISTS painting_email_pending ON painting_email_outbox(sent_at,next_attempt_at);
            """;
        command.ExecuteNonQuery(); using var tx = db.BeginTransaction();
        var site = Get(db, tx, "config", "site");
        if (site is null)
        {
            site = Defaults();
            AddNewServices(site);
            Put(db, tx, "config", "site", site);
        }
        else if (site["settings"] is JsonObject settings && string.Equals(S(settings, "name"), "Moji decoration", StringComparison.OrdinalIgnoreCase))
        {
            settings["name"] = "MT decoration";
            AddNewServices(site);
            Put(db, tx, "config", "site", site);
        }
        tx.Commit();
    }
    private SqliteConnection Open() { var connection = new SqliteConnection(connectionString); connection.Open(); return connection; }
    private static string Id() => Guid.NewGuid().ToString("N");
    private static string Now() => DateTimeOffset.UtcNow.ToString("O");
    private static string Token() => Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)).TrimEnd('=').Replace('+', '-').Replace('/', '_');
    private static JsonNode? Clone(JsonNode? value) => value?.DeepClone();
    private static JsonObject Obj(object value) => JsonSerializer.SerializeToNode(value)!.AsObject();
    private static string S(JsonObject obj, string key, int limit = 2000, string fallback = "")
    {
        var node = obj[key]; if (node is null) return fallback;
        if (node is not JsonValue value || !value.TryGetValue<string>(out var result))
        {
            if (node is JsonValue number && number.TryGetValue<int>(out var integer)) return integer.ToString(CultureInfo.InvariantCulture);
            throw new PaintingProblem(400, "Please use text for this field.");
        }
        result = result.Trim(); if (result.Length > limit) throw new PaintingProblem(400, $"A field exceeds the {limit:N0} character limit."); return result;
    }
    private static bool B(JsonObject obj, string key) => obj[key] is JsonValue value && ((value.TryGetValue<bool>(out var boolean) && boolean) || (value.TryGetValue<string>(out var text) && text == "true"));
    private static JsonArray Array(JsonObject obj, string key) => obj[key] as JsonArray ?? new();
    private static JsonObject? Get(SqliteConnection db, SqliteTransaction tx, string kind, string id)
    {
        using var command = db.CreateCommand(); command.Transaction = tx; command.CommandText = "SELECT body FROM painting_records WHERE kind=$kind AND id=$id";
        command.Parameters.AddWithValue("$kind", kind); command.Parameters.AddWithValue("$id", id); return command.ExecuteScalar() is string body ? JsonNode.Parse(body)!.AsObject() : null;
    }
    private static List<JsonObject> All(SqliteConnection db, SqliteTransaction tx, string kind)
    {
        using var command = db.CreateCommand(); command.Transaction = tx; command.CommandText = "SELECT body FROM painting_records WHERE kind=$kind ORDER BY rowid DESC"; command.Parameters.AddWithValue("$kind", kind);
        using var reader = command.ExecuteReader(); var list = new List<JsonObject>(); while (reader.Read()) list.Add(JsonNode.Parse(reader.GetString(0))!.AsObject()); return list;
    }
    private static void Put(SqliteConnection db, SqliteTransaction tx, string kind, string id, JsonObject body)
    {
        using var command = db.CreateCommand(); command.Transaction = tx; command.CommandText = "INSERT INTO painting_records(kind,id,body) VALUES($kind,$id,$body) ON CONFLICT(kind,id) DO UPDATE SET body=excluded.body";
        command.Parameters.AddWithValue("$kind", kind); command.Parameters.AddWithValue("$id", id); command.Parameters.AddWithValue("$body", body.ToJsonString()); command.ExecuteNonQuery();
    }
    private static void Delete(SqliteConnection db, SqliteTransaction tx, string kind, string id)
    {
        using var command = db.CreateCommand(); command.Transaction = tx; command.CommandText = "DELETE FROM painting_records WHERE kind=$kind AND id=$id"; command.Parameters.AddWithValue("$kind", kind); command.Parameters.AddWithValue("$id", id); command.ExecuteNonQuery();
    }
    private static JsonArray ToArray(IEnumerable<JsonObject> objects) => new(objects.Select(o => (JsonNode)o.DeepClone()).ToArray());
    private static JsonObject Defaults() => Obj(new
    {
        settings = new { name = "MT decoration", tagline = "A considered finish. A home that feels like you.", email = "", phone = "", area = "", whatsapp = "", working_hours = "", notifications = true },
        services = new[] {
            new { id = "interior", title = "Interior painting", description = "Thoughtful preparation, beautiful colour and a carefully finished space. Walls, ceilings and woodwork, from one room to a whole home." },
            new { id = "exterior", title = "Exterior painting", description = "Protect and refresh your property with careful preparation and durable finishes for British weather." },
            new { id = "wallpaper", title = "Wallpapering", description = "From a statement wall to a whole room, careful alignment and crisp edges let your chosen pattern shine." },
            new { id = "residential", title = "Residential decorating", description = "A considered refresh for the spaces you live in, with clear communication and care for your home." },
            new { id = "commercial", title = "Commercial decorating", description = "Practical painting and decorating for workplaces, shops and hospitality spaces, planned around your business." }
        },
        gallery = new object[] { }
    });
    private static void AddNewServices(JsonObject site)
    {
        if (site["services"] is not JsonArray services)
        {
            services = new JsonArray();
            site["services"] = services;
        }
        foreach (var service in new[]
        {
            new { id = "flooring", title = "Parquet & laminate flooring", description = "Fitting parquet and laminate flooring, including the finishing trims." },
            new { id = "maintenance", title = "Property maintenance", description = "Routine upkeep and small repairs for homes and businesses." },
            new { id = "handyman", title = "Handyman jobs", description = "Help with odd jobs such as fitting shelves, assembling furniture and small fixes." }
        })
        {
            if (services.OfType<JsonObject>().Any(existing => S(existing, "id") == service.id || string.Equals(S(existing, "title"), service.title, StringComparison.OrdinalIgnoreCase))) continue;
            services.Add(Obj(service));
        }
    }
    public IResult Handle(string method, string route, JsonObject input, string tokenQuery)
    {
        lock (gate) { using var db = Open(); using var tx = db.BeginTransaction(); var result = Dispatch(db, tx, method, route.TrimEnd('/'), input, tokenQuery); tx.Commit(); return result; }
    }
    private static JsonObject Need(SqliteConnection db, SqliteTransaction tx, string kind, string id) => Get(db, tx, kind, id) ?? throw new PaintingProblem(404, "This record could not be found.");
    private static void Notify(SqliteConnection db, SqliteTransaction tx, string title, string message, string enquiryId)
    {
        var settings = Need(db, tx, "config", "site")["settings"]!.AsObject();
        if (!B(settings, "notifications")) return;
        var id = Id(); Put(db, tx, "notification", id, Obj(new { id, title, message, enquiry_id = enquiryId, created_at = Now(), read = false }));
    }
    private static JsonObject State(SqliteConnection db, SqliteTransaction tx)
    {
        var state = Need(db, tx, "config", "site"); foreach (var (key, kind) in new[] { ("enquiries", "enquiry"), ("customers", "customer"), ("events", "event"), ("reviews", "review"), ("notifications", "notification") }) state[key] = ToArray(All(db, tx, kind)); return state;
    }
    private static JsonObject Site(SqliteConnection db, SqliteTransaction tx)
    {
        var result = Need(db, tx, "config", "site"); result["gallery"] = ToArray(Array(result, "gallery").OfType<JsonObject>().Where(g => B(g, "consent"))); var reviews = new JsonArray();
        foreach (var review in All(db, tx, "review"))
        {
            var enquiry = Get(db, tx, "enquiry", S(review, "enquiry_id")); if (S(review, "status") != "published" || !B(review, "consent") || enquiry is null || S(enquiry, "status") != "Completed") continue;
            var visible = new JsonObject(); foreach (var key in new[] { "id", "rating", "text", "display_name", "created_at", "response", "service" }) visible[key] = Clone(review[key]); visible["verified"] = true;
            visible["photos"] = B(review, "photos_approved") ? ToArray(Array(review, "photos").OfType<JsonObject>().Select(p => { var copy = (JsonObject)p.DeepClone(); copy["url"] = "/api/painting/media/" + S(p, "id"); return copy; })) : new JsonArray(); reviews.Add(visible);
        }
        result["reviews"] = reviews; return result;
    }
    private static JsonObject Tracked(SqliteConnection db, SqliteTransaction tx, string token)
    {
        if (!Regex.IsMatch(token, "^[A-Za-z0-9_-]{43}$")) throw new PaintingProblem(404, "This tracking link is invalid or has been replaced. Please ask the business for a new link.");
        return All(db, tx, "enquiry").FirstOrDefault(e => CryptographicOperations.FixedTimeEquals(System.Text.Encoding.UTF8.GetBytes(S(e, "token")), System.Text.Encoding.UTF8.GetBytes(token))) ?? throw new PaintingProblem(404, "This tracking link is invalid or has been replaced. Please ask the business for a new link.");
    }
    private static JsonObject TrackingView(SqliteConnection db, SqliteTransaction tx, JsonObject enquiry, string token)
    {
        var result = new JsonObject(); foreach (var key in new[] { "reference", "title", "service", "status", "updated_at", "dates_confirmed", "public_message", "milestones", "skipped_stages", "review_requested" }) result[key] = Clone(enquiry[key]);
        result["start"] = B(enquiry, "dates_confirmed") ? S(enquiry, "start") : ""; result["end"] = B(enquiry, "dates_confirmed") ? S(enquiry, "end") : "";
        result["appointments"] = ToArray(All(db, tx, "event")
            .Where(e => S(e, "enquiry_id") == S(enquiry, "id") && B(e, "customer_visible") && S(e, "type") is "appointment" or "job")
            .OrderBy(e => S(e, "start"))
            .Select(e => { var visible = new JsonObject(); foreach (var key in new[] { "title", "type", "start", "end", "all_day" }) visible[key] = Clone(e[key]); return visible; }));
        var review = All(db, tx, "review").FirstOrDefault(r => S(r, "enquiry_id") == S(enquiry, "id")); result["review_submitted"] = review is not null; result["can_review"] = S(enquiry, "status") == "Completed" && B(enquiry, "is_job");
        result["photos"] = ToArray(Array(enquiry, "photos").OfType<JsonObject>().Select(p => { var copy = (JsonObject)p.DeepClone(); copy["url"] = "/api/painting/photos/" + S(p, "id") + "?token=" + token; return copy; }));
        if (review is not null) { var visible = new JsonObject(); foreach (var key in new[] { "rating", "text", "display_name", "consent", "status", "created_at" }) visible[key] = Clone(review[key]); result["review"] = visible; } return result;
    }
    private static string DateField(JsonObject input, string key, bool allowTime = false)
    {
        var raw = S(input, key, 30); if (raw == "") return "";
        if (allowTime && Regex.IsMatch(raw, @"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$") && DateTime.TryParse(raw, CultureInfo.InvariantCulture, DateTimeStyles.None, out var stamp)) return stamp.ToString("yyyy-MM-ddTHH:mm");
        if (DateOnly.TryParseExact(raw, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var day)) return day.ToString("yyyy-MM-dd"); throw new PaintingProblem(400, "Please enter a valid date or time.");
    }
    private static JsonArray CleanNotes(JsonNode? value)
    {
        if (value is not JsonArray entries || entries.Count > 300) throw new PaintingProblem(400, "Use a list of up to 300 private notes."); var result = new JsonArray();
        foreach (var n in entries) { if (n is not JsonObject note) throw new PaintingProblem(400, "Invalid note."); var body = S(note, "text", 10000); if (body != "") result.Add(Obj(new { id = S(note, "id", 100, Id()), text = body, date = S(note, "date", 60, Now()) })); } return result;
    }
    private static JsonArray Photos(SqliteConnection db, SqliteTransaction tx, JsonNode? value)
    {
        if (value is null) return new(); if (value is not JsonArray entries || entries.Count > 8) throw new PaintingProblem(400, "Choose up to eight photographs."); var result = new JsonArray();
        foreach (var node in entries)
        {
            if (node is not JsonObject image) throw new PaintingProblem(400, "Invalid photograph."); var encoded = S(image, "data", 7 * 1024 * 1024); if (encoded.StartsWith("data:")) encoded = encoded[(encoded.IndexOf(',') + 1)..];
            byte[] bytes; try { bytes = Convert.FromBase64String(encoded); } catch (FormatException) { throw new PaintingProblem(400, "A photograph could not be read."); }
            if (bytes.Length is < 24 or > 5 * 1024 * 1024) throw new PaintingProblem(400, "Each photograph must be a valid JPEG, PNG or WebP under 5 MB."); var mime = ImageType(bytes); if (mime is null) throw new PaintingProblem(400, "Only valid JPEG, PNG and WebP photographs are supported.");
            var id = Id(); var name = Path.GetFileName(S(image, "name", 200, "photograph")); using var command = db.CreateCommand(); command.Transaction = tx; command.CommandText = "INSERT INTO painting_media(id,name,mime,data) VALUES($id,$name,$mime,$data)";
            command.Parameters.AddWithValue("$id", id); command.Parameters.AddWithValue("$name", name); command.Parameters.AddWithValue("$mime", mime); command.Parameters.AddWithValue("$data", bytes); command.ExecuteNonQuery(); result.Add(Obj(new { id, name, url = "/api/painting/admin/photos/" + id }));
        }
        return result;
    }
    private static string? ImageType(byte[] bytes)
    {
        if (bytes.AsSpan(0, 8).SequenceEqual(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }) && bytes.AsSpan(12, 4).SequenceEqual("IHDR"u8))
        {
            static uint Big(byte[] data, int at) => System.Buffers.Binary.BinaryPrimitives.ReadUInt32BigEndian(data.AsSpan(at, 4));
            var width = Big(bytes, 16); var height = Big(bytes, 20); var hasData = false;
            if (width is 0 or > 30000 || height is 0 or > 30000 || (long)width * height > 100_000_000) return null;
            for (var cursor = 8; cursor + 12 <= bytes.Length;)
            {
                var length = Big(bytes, cursor); if (length > bytes.Length - cursor - 12) return null;
                var kind = bytes.AsSpan(cursor + 4, 4);
                if (kind.SequenceEqual("IDAT"u8) && length > 0) hasData = true;
                if (kind.SequenceEqual("IEND"u8)) return hasData && length == 0 && cursor + 12 == bytes.Length ? "image/png" : null;
                cursor += (int)length + 12;
            }
            return null;
        }
        if (bytes[0] == 255 && bytes[1] == 216 && bytes[2] == 255 && bytes[^2] == 255 && bytes[^1] == 217)
        {
            var dimensions = false;
            for (var cursor = 2; cursor + 4 < bytes.Length;)
            {
                if (bytes[cursor++] != 255) return null;
                while (cursor < bytes.Length && bytes[cursor] == 255) cursor++;
                if (cursor + 2 >= bytes.Length) return null;
                var marker = bytes[cursor++];
                if (marker == 0xda) return dimensions ? "image/jpeg" : null;
                if (marker is 0x01 or >= 0xd0 and <= 0xd9) continue;
                var length = (bytes[cursor] << 8) | bytes[cursor + 1];
                if (length < 2 || cursor + length > bytes.Length) return null;
                if (marker is >= 0xc0 and <= 0xcf && marker is not (0xc4 or 0xc8 or 0xcc))
                {
                    if (length < 8) return null;
                    var height = (bytes[cursor + 3] << 8) | bytes[cursor + 4]; var width = (bytes[cursor + 5] << 8) | bytes[cursor + 6];
                    if (width is 0 or > 30000 || height is 0 or > 30000 || (long)width * height > 100_000_000) return null;
                    dimensions = true;
                }
                cursor += length;
            }
        }
        if (bytes.AsSpan(0, 4).SequenceEqual("RIFF"u8) && bytes.AsSpan(8, 4).SequenceEqual("WEBP"u8) && BitConverter.ToUInt32(bytes, 4) + 8 == bytes.Length && (bytes.AsSpan(12, 4).SequenceEqual("VP8 "u8) || bytes.AsSpan(12, 4).SequenceEqual("VP8L"u8) || bytes.AsSpan(12, 4).SequenceEqual("VP8X"u8))) return "image/webp"; return null;
    }
    private static void ValidateContact(JsonObject record, bool requireContact)
    {
        if (S(record, "name") == "") throw new PaintingProblem(400, "Add a name for the request.");
        if (requireContact && S(record, "email") == "" && S(record, "phone") == "") throw new PaintingProblem(400, "Add a telephone number or email address.");
        if (S(record, "email") != "" && !Regex.IsMatch(S(record, "email"), @"^[^\s@]+@[^\s@]+\.[^\s@]+$")) throw new PaintingProblem(400, "Please enter a valid email address."); if (S(record, "phone") != "" && Regex.Replace(S(record, "phone"), @"\D", "").Length < 7) throw new PaintingProblem(400, "Please enter a valid telephone number.");
    }
    private static JsonObject CreateEnquiry(SqliteConnection db, SqliteTransaction tx, JsonObject input, bool admin, bool requireDescription)
    {
        string? requestId = null, fingerprint = null;
        if (!admin && input.ContainsKey("request_id"))
        {
            if (!Guid.TryParse(S(input,"request_id",100),out var parsed)) throw new PaintingProblem(400,"Use a valid request reference.");
            requestId=parsed.ToString("N"); fingerprint=Convert.ToHexString(SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(input.ToJsonString())));
            var previous=Get(db,tx,"enquiry",requestId);
            if(previous is not null)
            {
                if(S(previous,"submission_fingerprint")!=fingerprint) throw new PaintingProblem(409,"This request reference was already used. Please reload before sending a different request.");
                return previous;
            }
        }
        var record = Obj(new { id = Id(), reference = "MD-" + DateTime.UtcNow.Year + "-" + Convert.ToHexString(RandomNumberGenerator.GetBytes(4)), title = "Your decorating project", name = "", email = "", phone = "", description = "", service = "", address = "", status = Stages[0], is_job = false, is_demo = false, archived = false, created_at = Now(), updated_at = Now(), start = "", end = "", working_hours = "", dates_confirmed = false, price = "", public_message = "Thank you. Your request is safely with us. We’ll review the details and get in touch.", skipped_stages = new string[] { }, notes = new object[] { }, photos = new object[] { }, customer_id = "", token = Token(), review_requested = false, milestones = new[] { new { stage = Stages[0], date = Now() } } });
        if(requestId is not null) {record["id"]=requestId;record["submission_fingerprint"]=fingerprint;}
        foreach (var (field, limit) in new[] { ("name", 120), ("email", 254), ("phone", 60), ("description", 10000), ("service", 150), ("address", 500), ("rooms", 50), ("measurements", 500), ("property_type", 150), ("surface_condition", 1000), ("colours", 1000), ("budget", 200), ("additional", 5000) }) record[field] = S(input, field, limit);
        record["preferred_date"] = DateField(input, "preferred_date"); ValidateContact(record, !admin);
        if (requireDescription && S(record, "description", 10000) == "") throw new PaintingProblem(400, "Add a description of the work.");
        record["title"] = S(input, "title", 180, S(record, "service") != "" ? S(record, "service") : "Your decorating project");
        var customerId = admin ? S(input, "customer_id", 100) : "";
        JsonObject? customer = customerId != "" ? Need(db, tx, "customer", customerId) : All(db, tx, "customer").FirstOrDefault(c => (S(record, "email") != "" && string.Equals(S(c, "email"), S(record, "email"), StringComparison.OrdinalIgnoreCase)) || (S(record, "phone") != "" && Regex.Replace(S(c, "phone"), @"\D", "") == Regex.Replace(S(record, "phone"), @"\D", "")));
        if (customer is null)
        {
            customerId = Id(); customer = Obj(new { id = customerId, name = S(record, "name"), email = S(record, "email"), phone = S(record, "phone"), address = S(record, "address"), notes = new object[] { }, created_at = Now(), is_demo = false }); Put(db, tx, "customer", customerId, customer);
        }
        record["customer_id"] = S(customer, "id"); record["photos"] = Photos(db, tx, input["photos"]);
        if (admin) ApplyEnquiry(record, input);
        SyncJob(db, tx, record, B(input, "allow_overlap")); Put(db, tx, "enquiry", S(record, "id"), record);
        if (!admin) QueueQuoteEmail(db, tx, S(record, "id"));
        Notify(db, tx, "New enquiry", S(record, "name") + " · " + S(record, "service"), S(record, "id")); return record;
    }
    private static void ApplyEnquiry(JsonObject record, JsonObject input)
    {
        var oldStatus = S(record, "status");
        foreach (var (field, limit) in new[] { ("title", 180), ("name", 120), ("email", 254), ("phone", 60), ("description", 10000), ("address", 500), ("service", 150), ("working_hours", 120), ("price", 100), ("public_message", 3000), ("budget", 200), ("additional", 5000) }) if (input.ContainsKey(field)) record[field] = S(input, field, limit);
        ValidateContact(record, false);
        if (input.ContainsKey("status"))
        {
            var status = S(input, "status"); if (!Stages.Contains(status) && status is not ("Cancelled" or "Declined")) throw new PaintingProblem(400, "Choose a valid project stage."); record["status"] = status;
            if (status != oldStatus) { var milestones = new JsonArray(Array(record, "milestones").Where(m => m is JsonObject o && S(o, "stage") != status).Select(Clone).ToArray()); milestones.Add(Obj(new { stage = status, date = Now() })); record["milestones"] = milestones; }
        }
        foreach (var field in new[] { "is_job", "archived", "dates_confirmed" }) if (input.ContainsKey(field)) record[field] = B(input, field);
        if (input.ContainsKey("notes")) record["notes"] = CleanNotes(input["notes"]);
        if (input.ContainsKey("skipped_stages"))
        {
            if (input["skipped_stages"] is not JsonArray skips || skips.Any(s => s is not JsonValue value || !value.TryGetValue<string>(out var stage) || !Stages[1..^1].Contains(stage))) throw new PaintingProblem(400, "Only intermediate progress stages can be skipped."); record["skipped_stages"] = skips.DeepClone();
        }
        foreach (var field in new[] { "start", "end" }) if (input.ContainsKey(field)) record[field] = DateField(input, field, true);
        if (S(record, "start") != "" && S(record, "end") != "" && DateTime.Parse(S(record, "end"), CultureInfo.InvariantCulture) < DateTime.Parse(S(record, "start"), CultureInfo.InvariantCulture)) throw new PaintingProblem(400, "The end date must be after the start date.");
        if (B(record, "dates_confirmed") && S(record, "start") == "") throw new PaintingProblem(400, "Add a start date before confirming dates for the customer.");
        if (B(input, "rotate_token")) { record["token"] = Token(); record.Remove("submission_fingerprint"); }
        if (S(record, "status") == "Completed")
        {
            record["is_job"] = true; record["completion_date"] ??= Now(); record["review_requested"] = true;
            if (oldStatus != "Completed" && !input.ContainsKey("public_message")) record["public_message"] = "Your decorating project is complete. Thank you for trusting us with your space. You can now share your feedback below.";
        }
        else { record["review_requested"] = false; if (B(input, "review_requested")) throw new PaintingProblem(400, "Review invitations are available only for completed jobs."); }
        record["updated_at"] = Now();
    }
    private static (DateTime Start, DateTime End) EventTimes(JsonObject record)
    {
        if (!DateTime.TryParse(S(record, "start"), CultureInfo.InvariantCulture, DateTimeStyles.None, out var start) || !DateTime.TryParse(S(record, "end"), CultureInfo.InvariantCulture, DateTimeStyles.None, out var end) || end <= start) throw new PaintingProblem(400, "Add valid start and end times, with the end after the start."); return (start, end);
    }
    private static List<JsonObject> Conflicts(SqliteConnection db, SqliteTransaction tx, JsonObject candidate, string exclude)
    {
        var (start, end) = EventTimes(candidate); return All(db, tx, "event").Where(e => S(e, "id") != exclude && start < EventTimes(e).End && end > EventTimes(e).Start).ToList();
    }
    private static void SyncJob(SqliteConnection db, SqliteTransaction tx, JsonObject record, bool allowOverlap)
    {
        var linked = All(db, tx, "event").FirstOrDefault(e => S(e, "enquiry_id") == S(record, "id") && S(e, "type") == "job");
        if (!B(record, "is_job") || S(record, "start") == "" || S(record, "status") is "Cancelled" or "Declined") { if (linked is not null) Delete(db, tx, "event", S(linked, "id")); return; }
        var start = DateTime.Parse(S(record, "start"), CultureInfo.InvariantCulture); var end = DateTime.Parse(S(record, "end") != "" ? S(record, "end") : S(record, "start"), CultureInfo.InvariantCulture); var allDay = !S(record, "start").Contains('T');
        if (allDay) end = end.AddDays(1); else if (end <= start) end = start.AddHours(8);
        var entry = Obj(new { id = linked is not null ? S(linked, "id") : Id(), title = S(record, "title"), type = "job", start = start.ToString("yyyy-MM-ddTHH:mm"), end = end.ToString("yyyy-MM-ddTHH:mm"), all_day = allDay, repeat = "none", repeat_until = "", customer_id = S(record, "customer_id"), enquiry_id = S(record, "id"), notes = new object[] { } });
        if (linked is not null) entry["notes"] = Clone(linked["notes"]);
        entry["customer_visible"] = B(record, "dates_confirmed");
        var intervalChanged = linked is null || S(linked, "start") != S(entry, "start") || S(linked, "end") != S(entry, "end");
        var collisions = intervalChanged ? Conflicts(db, tx, entry, S(entry, "id")) : [];
        if (collisions.Count > 0 && !allowOverlap) throw new PaintingProblem(409, "This schedule overlaps existing time. Confirm the overlap to continue.", ToArray(collisions)); Put(db, tx, "event", S(entry, "id"), entry);
    }
    private static (JsonObject Entry, JsonArray Events) SaveEvent(SqliteConnection db, SqliteTransaction tx, JsonObject input, JsonObject? old = null)
    {
        var entry = old is null ? Obj(new { id = Id(), title = "", type = "appointment", start = "", end = "", all_day = false, repeat = "none", repeat_until = "", customer_id = "", enquiry_id = "", notes = new object[] { } }) : (JsonObject)old.DeepClone();
        foreach (var (field, limit) in new[] { ("title", 200), ("type", 30), ("repeat", 20), ("customer_id", 100), ("enquiry_id", 100) }) if (input.ContainsKey(field)) entry[field] = S(input, field, limit);
        if (old is not null && S(old, "type") == "job" && S(old, "enquiry_id") != "" && (S(entry, "type") != "job" || S(entry, "enquiry_id") != S(old, "enquiry_id")))
            throw new PaintingProblem(400, "A linked job event must keep its job type and project association. Edit its project or create a separate appointment instead.");
        if (S(entry, "title") == "") throw new PaintingProblem(400, "Add an event title.");
        if (!new[] { "job", "appointment", "blocked", "personal" }.Contains(S(entry, "type")) || !new[] { "none", "daily", "weekly" }.Contains(S(entry, "repeat"))) throw new PaintingProblem(400, "Choose a valid event type and repeat option.");
        foreach (var field in new[] { "start", "end" }) if (input.ContainsKey(field)) entry[field] = DateField(input, field, true);
        if (input.ContainsKey("all_day")) entry["all_day"] = B(input, "all_day");
        if (input.ContainsKey("repeat_until")) entry["repeat_until"] = DateField(input, "repeat_until");
        if (input.ContainsKey("notes")) entry["notes"] = CleanNotes(input["notes"]);
        if (S(entry, "customer_id") != "") Need(db, tx, "customer", S(entry, "customer_id"));
        var linked = S(entry, "enquiry_id") != "" ? Need(db, tx, "enquiry", S(entry, "enquiry_id")) : null;
        // Only an explicitly linked visit or job can be shared. Project links never grant access to private notes.
        var canShare = linked is not null && S(entry, "type") is "appointment" or "job";
        entry["customer_visible"] = canShare && (input.ContainsKey("customer_visible") ? B(input, "customer_visible") : old is null || S(old, "enquiry_id") != S(entry, "enquiry_id") || B(old, "customer_visible"));
        if (linked is not null && S(entry, "type") is "appointment" or "job") entry["customer_id"] = S(linked, "customer_id");
        if (linked is not null && S(entry, "type") == "job")
        {
            entry["customer_id"] = S(linked, "customer_id");
            if (All(db, tx, "event").Any(e => S(e, "enquiry_id") == S(linked, "id") && S(e, "type") == "job" && S(e, "id") != S(entry, "id"))) throw new PaintingProblem(400, "This job already has a calendar entry. Edit its existing event.");
            if (S(entry, "repeat") != "none") throw new PaintingProblem(400, "A linked job has one date range. Use appointments for repeated visits.");
        }
        var (start, end) = EventTimes(entry);
        if (B(entry, "all_day"))
        {
            if (start.TimeOfDay != TimeSpan.Zero || end.TimeOfDay != TimeSpan.Zero || end - start < TimeSpan.FromDays(1))
                throw new PaintingProblem(400, "All-day events must begin and end at midnight and cover at least one full day. The end date is exclusive.");
            entry["start"] = start.ToString("yyyy-MM-ddTHH:mm");
            entry["end"] = end.ToString("yyyy-MM-ddTHH:mm");
        }
        var entries = new List<JsonObject> { entry };
        if (old is null && S(entry, "repeat") != "none")
        {
            var until = S(entry, "repeat_until") != "" ? DateTime.Parse(S(entry, "repeat_until"), CultureInfo.InvariantCulture).Date : start.Date.AddDays(28); var step = S(entry, "repeat") == "daily" ? 1 : 7;
            if (until < start.Date || (until - start.Date).TotalDays > 366) throw new PaintingProblem(400, "Choose a repeat end date within one year of the first event.");
            entry["series_id"] = Id();
            for (var cursor = start.AddDays(step); cursor.Date <= until; cursor = cursor.AddDays(step))
            {
                if (entries.Count >= 90) throw new PaintingProblem(400, "Create up to 90 repeated events at a time."); var occurrence = (JsonObject)entry.DeepClone(); occurrence["id"] = Id(); occurrence["start"] = cursor.ToString("yyyy-MM-ddTHH:mm"); occurrence["end"] = (cursor + (end - start)).ToString("yyyy-MM-ddTHH:mm"); entries.Add(occurrence);
            }
        }
        var intervalChanged = old is null || S(old, "start") != S(entry, "start") || S(old, "end") != S(entry, "end");
        var collisions = intervalChanged ? entries.SelectMany(e => Conflicts(db, tx, e, S(entry, "id"))).ToList() : [];
        for (var i = 0; i < entries.Count; i++) { var a = EventTimes(entries[i]); if (entries.Take(i).Any(e => a.Start < EventTimes(e).End && a.End > EventTimes(e).Start)) collisions.Add(entries[i]); }
        if (collisions.Count > 0 && !B(input, "allow_overlap")) throw new PaintingProblem(409, "This event overlaps existing time. Confirm the overlap to continue.", ToArray(collisions));
        foreach (var occurrence in entries) Put(db, tx, "event", S(occurrence, "id"), occurrence);
        if (linked is not null && S(entry, "type") == "job")
        {
            var changes = Obj(new { is_job = true, start = B(entry, "all_day") ? start.ToString("yyyy-MM-dd") : S(entry, "start"), end = B(entry, "all_day") ? end.AddDays(-1).ToString("yyyy-MM-dd") : S(entry, "end"), dates_confirmed = B(entry, "customer_visible") });
            if (S(linked, "status") is not ("Work in Progress" or "Completed")) changes["status"] = "Job Scheduled";
            ApplyEnquiry(linked, changes); Put(db, tx, "enquiry", S(linked, "id"), linked);
        }
        return (entry, ToArray(entries));
    }
    private static IResult Photo(SqliteConnection db, SqliteTransaction tx, string id)
    {
        using var command = db.CreateCommand(); command.Transaction = tx; command.CommandText = "SELECT mime,data FROM painting_media WHERE id=$id"; command.Parameters.AddWithValue("$id", id); using var reader = command.ExecuteReader(); if (!reader.Read()) throw new PaintingProblem(404, "Photograph not found."); return Results.File((byte[])reader["data"], reader.GetString(0));
    }
    private static void RemoveMedia(SqliteConnection db, SqliteTransaction tx, string id) { using var command = db.CreateCommand(); command.Transaction = tx; command.CommandText = "DELETE FROM painting_media WHERE id=$id"; command.Parameters.AddWithValue("$id", id); command.ExecuteNonQuery(); }
    private static void RemoveEnquiry(SqliteConnection db, SqliteTransaction tx, JsonObject enquiry, bool cleanCustomer = true)
    {
        var id = S(enquiry, "id"); foreach (var photo in Array(enquiry, "photos").OfType<JsonObject>()) RemoveMedia(db, tx, S(photo, "id"));
        foreach (var review in All(db, tx, "review").Where(r => S(r, "enquiry_id") == id)) { foreach (var photo in Array(review, "photos").OfType<JsonObject>()) RemoveMedia(db, tx, S(photo, "id")); Delete(db, tx, "review", S(review, "id")); }
        foreach (var entry in All(db, tx, "event").Where(e => S(e, "enquiry_id") == id)) Delete(db, tx, "event", S(entry, "id"));
        foreach (var notification in All(db, tx, "notification").Where(n => S(n, "enquiry_id") == id)) Delete(db, tx, "notification", S(notification, "id"));
        using (var pending = db.CreateCommand()) { pending.Transaction = tx; pending.CommandText = "DELETE FROM painting_email_outbox WHERE enquiry_id=$id"; pending.Parameters.AddWithValue("$id",id); pending.ExecuteNonQuery(); }
        Delete(db, tx, "enquiry", id);
        if (cleanCustomer && !All(db, tx, "enquiry").Any(e => S(e, "customer_id") == S(enquiry, "customer_id")))
        {
            foreach (var entry in All(db, tx, "event").Where(e => S(e, "customer_id") == S(enquiry, "customer_id"))) Delete(db, tx, "event", S(entry, "id"));
            Delete(db, tx, "customer", S(enquiry, "customer_id"));
        }
    }
}
