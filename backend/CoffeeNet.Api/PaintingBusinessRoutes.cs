using System.Globalization;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using Microsoft.Data.Sqlite;

namespace CoffeeNet.Api;

public sealed partial class PaintingStore
{
    private static IResult Dispatch(SqliteConnection db, SqliteTransaction tx, string method, string route, JsonObject input, string tokenQuery)
    {
        var parts = route.Split('/', StringSplitOptions.RemoveEmptyEntries);
        if (method == "GET")
        {
            if (route == "/site") return Results.Json(Site(db, tx));
            if (route == "/admin/state") return Results.Json(State(db, tx));
            if (route == "/admin/export") return Results.File(System.Text.Encoding.UTF8.GetBytes(State(db, tx).ToJsonString(new JsonSerializerOptions { WriteIndented = true })), "application/json", "mt-decoration-backup.json");
            if (parts.Length == 2 && parts[0] == "track") return Results.Json(TrackingView(db, tx, Tracked(db, tx, parts[1]), parts[1]));
            if (parts.Length == 3 && parts[0] == "admin" && parts[1] == "photos") return Photo(db, tx, parts[2]);
            if (parts.Length == 2 && parts[0] == "photos")
            {
                var enquiry = Tracked(db, tx, tokenQuery); var review = All(db, tx, "review").FirstOrDefault(r => S(r, "enquiry_id") == S(enquiry, "id"));
                if (!Array(enquiry, "photos").OfType<JsonObject>().Concat(review is null ? [] : Array(review, "photos").OfType<JsonObject>()).Any(p => S(p, "id") == parts[1])) throw new PaintingProblem(404, "Photograph not found."); return Photo(db, tx, parts[1]);
            }
            if (parts.Length == 2 && parts[0] == "media")
            {
                var site = Site(db, tx); if (!GalleryReferences(site, parts[1]) && !Array(site, "reviews").OfType<JsonObject>().SelectMany(r => Array(r, "photos").OfType<JsonObject>()).Any(p => S(p, "id") == parts[1])) throw new PaintingProblem(404, "Photograph not found."); return Photo(db, tx, parts[1]);
            }
        }
        if (method == "POST" && route is "/enquiries" or "/contact" or "/admin/enquiries")
        {
            var enquiry = CreateEnquiry(db, tx, input, admin: route == "/admin/enquiries", requireDescription: route != "/enquiries");
            return route.StartsWith("/admin") ? Results.Json(new { ok = true, enquiry }, statusCode: 201) : Results.Json(new { id = S(enquiry, "id"), reference = S(enquiry, "reference"), token = S(enquiry, "token"), tracking_url = "/painting/track/" + S(enquiry, "token"), message = "Your request is saved. Keep your private tracking link. Customer email and text confirmations are not sent automatically." }, statusCode: 201);
        }
        if (parts.Length == 3 && parts[0] == "track" && parts[2] == "review" && method is "POST" or "PATCH")
        {
            var enquiry = Tracked(db, tx, parts[1]); if (S(enquiry, "status") != "Completed" || !B(enquiry, "is_job")) throw new PaintingProblem(403, "Reviews become available after the owner completes the job.");
            var old = All(db, tx, "review").FirstOrDefault(r => S(r, "enquiry_id") == S(enquiry, "id"));
            if (old is not null && method == "POST") throw new PaintingProblem(409, "You already submitted a review. Use the edit option to make a correction."); if (old is null && method == "PATCH") throw new PaintingProblem(404, "There is no review to edit yet.");
            var rating = input["rating"] is JsonValue rv && rv.TryGetValue<int>(out var integer) ? integer : int.TryParse(S(input, "rating"), out var parsed) ? parsed : 0;
            if (rating is < 1 or > 5) throw new PaintingProblem(400, "Choose a star rating from 1 to 5.");
            var body = S(input, "text", 5000); var displayName = S(input, "display_name", 100); if (body == "" || displayName == "") throw new PaintingProblem(400, "Add your written review and a public display name.");
            var review = Obj(new { id = old is null ? Id() : S(old, "id"), enquiry_id = S(enquiry, "id"), customer_id = S(enquiry, "customer_id"), customer_name = S(enquiry, "name"), job_title = S(enquiry, "title"), reference = S(enquiry, "reference"), service = S(enquiry, "service"), rating, text = body, display_name = displayName, consent = B(input, "consent"), status = "pending", response = old is null ? "" : S(old, "response", 3000), created_at = old is null ? Now() : S(old, "created_at"), updated_at = Now(), photos_approved = false, moderation_reason = "" });
            review["photos"] = input.ContainsKey("photos") ? Photos(db, tx, input["photos"]) : old is null ? new JsonArray() : Clone(old["photos"]);
            if (old is not null && input.ContainsKey("photos")) foreach (var removed in Array(old, "photos").OfType<JsonObject>()) RemoveMedia(db, tx, S(removed, "id"));
            Put(db, tx, "review", S(review, "id"), review); Notify(db, tx, old is null ? "New review" : "Review corrected", S(enquiry, "name") + " shared " + rating + "-star feedback.", S(enquiry, "id"));
            var visible = new JsonObject(); foreach (var key in new[] { "id", "rating", "text", "display_name", "consent", "status" }) visible[key] = Clone(review[key]); return Results.Json(new { ok = true, review = visible }, statusCode: old is null ? 201 : 200);
        }
        if (parts.Length == 3 && parts[0] == "admin" && parts[1] == "enquiries" && method is "PATCH" or "DELETE")
        {
            var enquiry = Need(db, tx, "enquiry", parts[2]); if (method == "DELETE") { RemoveEnquiry(db, tx, enquiry); return Results.Ok(new { ok = true }); }
            var oldStatus = S(enquiry, "status"); ApplyEnquiry(enquiry, input); if (input.ContainsKey("customer_id")) { Need(db, tx, "customer", S(input, "customer_id")); enquiry["customer_id"] = S(input, "customer_id"); }
            SyncJob(db, tx, enquiry, B(input, "allow_overlap")); Put(db, tx, "enquiry", parts[2], enquiry); if (oldStatus != S(enquiry, "status")) Notify(db, tx, "Project updated", S(enquiry, "title") + " · " + S(enquiry, "status"), parts[2]); return Results.Ok(new { ok = true, enquiry });
        }
        if (parts.Length == 3 && parts[0] == "admin" && parts[1] == "customers" && method is "PATCH" or "DELETE")
        {
            var customer = Need(db, tx, "customer", parts[2]);
            if (method == "DELETE") { foreach (var enquiry in All(db, tx, "enquiry").Where(e => S(e, "customer_id") == parts[2])) RemoveEnquiry(db, tx, enquiry, false); foreach (var entry in All(db, tx, "event").Where(e => S(e, "customer_id") == parts[2])) Delete(db, tx, "event", S(entry, "id")); Delete(db, tx, "customer", parts[2]); return Results.Ok(new { ok = true }); }
            foreach (var (field, limit) in new[] { ("name", 120), ("email", 254), ("phone", 60), ("address", 500) }) if (input.ContainsKey(field)) customer[field] = S(input, field, limit);
            if (S(customer, "name") == "") throw new PaintingProblem(400, "Customer name is required."); if (input.ContainsKey("notes")) customer["notes"] = CleanNotes(input["notes"]); Put(db, tx, "customer", parts[2], customer); return Results.Ok(new { ok = true, customer });
        }
        if (route == "/admin/events" && method == "POST") { var saved = SaveEvent(db, tx, input); return Results.Json(new { ok = true, @event = saved.Entry, events = saved.Events }, statusCode: 201); }
        if (parts.Length == 3 && parts[0] == "admin" && parts[1] == "events" && method is "PATCH" or "DELETE")
        {
            var entry = Need(db, tx, "event", parts[2]);
            if (method == "DELETE")
            {
                Delete(db, tx, "event", parts[2]); if (S(entry, "type") == "job" && S(entry, "enquiry_id") != "") { var enquiry = Get(db, tx, "enquiry", S(entry, "enquiry_id")); if (enquiry is not null) { enquiry["start"] = ""; enquiry["end"] = ""; enquiry["dates_confirmed"] = false; enquiry["updated_at"] = Now(); Put(db, tx, "enquiry", S(enquiry, "id"), enquiry); } } return Results.Ok(new { ok = true });
            }
            var saved = SaveEvent(db, tx, input, entry); return Results.Ok(new { ok = true, @event = saved.Entry, events = saved.Events });
        }
        if (parts.Length == 3 && parts[0] == "admin" && parts[1] == "reviews" && method == "PATCH")
        {
            var review = Need(db, tx, "review", parts[2]); var status = S(input, "status", 30, S(review, "status")); if (status is not ("pending" or "published" or "removed")) throw new PaintingProblem(400, "Choose a valid review status.");
            if (status == "published" && (!B(review, "consent") || S(Need(db, tx, "enquiry", S(review, "enquiry_id")), "status") != "Completed")) throw new PaintingProblem(400, "Publication requires customer consent and a completed job.");
            var reason = S(input, "moderation_reason", 1000, S(review, "moderation_reason"));
            if (status == "removed" && !new[] { "spam", "abuse", "abusive", "personal information", "privacy", "duplicate" }.Any(word => reason.Contains(word, StringComparison.OrdinalIgnoreCase))) throw new PaintingProblem(400, "Give a reason involving spam, abuse, duplicate content or personal information. Low ratings are not a removal reason.");
            review["status"] = status; review["moderation_reason"] = reason; if (input.ContainsKey("response")) review["response"] = S(input, "response", 3000); if (input.ContainsKey("photos_approved")) review["photos_approved"] = B(input, "photos_approved"); review["updated_at"] = Now(); Put(db, tx, "review", parts[2], review); return Results.Ok(new { ok = true, review });
        }
        if (route == "/admin/settings" && method == "PATCH")
        {
            var config = Need(db, tx, "config", "site"); var settings = config["settings"]!.AsObject();
            var previousGalleryMedia = Array(config, "gallery").OfType<JsonObject>().Select(g => S(g, "photo_id")).Where(id => id != "").Distinct().ToList();
            if (input["settings"] is JsonObject supplied)
            {
                foreach (var (field, limit) in new[] { ("name", 100), ("tagline", 300), ("email", 254), ("phone", 60), ("area", 500), ("whatsapp", 80), ("working_hours", 300) }) if (supplied.ContainsKey(field)) settings[field] = S(supplied, field, limit); if (supplied.ContainsKey("notifications")) settings["notifications"] = B(supplied, "notifications");
            }
            if (S(settings, "name") == "") throw new PaintingProblem(400, "Business name is required."); if (S(settings, "email") != "" && !Regex.IsMatch(S(settings, "email"), @"^[^\s@]+@[^\s@]+\.[^\s@]+$")) throw new PaintingProblem(400, "Please enter a valid business email.");
            if (input.ContainsKey("services"))
            {
                if (input["services"] is not JsonArray services || services.Count is < 1 or > 30 || services.Any(s => s is not JsonObject)) throw new PaintingProblem(400, "Keep between one and 30 services."); var clean = new JsonArray();
                foreach (var service in services.OfType<JsonObject>()) { var title = S(service, "title", 150); var description = S(service, "description", 3000); if (title == "" || description == "") throw new PaintingProblem(400, "Every service needs a title and description."); clean.Add(Obj(new { id = S(service, "id", 100, Id()), title, description })); } config["services"] = clean;
            }
            if (input.ContainsKey("gallery"))
            {
                if (input["gallery"] is not JsonArray gallery || gallery.Count > 100 || gallery.Any(g => g is not JsonObject)) throw new PaintingProblem(400, "Keep up to 100 gallery entries."); var clean = new JsonArray(); var old = Array(config, "gallery").OfType<JsonObject>().ToDictionary(g => S(g, "id"));
                foreach (var item in gallery.OfType<JsonObject>())
                {
                    var id = S(item, "id", 100, Id()); var entry = old.TryGetValue(id, out var existing) ? (JsonObject)existing.DeepClone() : new JsonObject(); entry["id"] = id; entry["title"] = S(item, "title", 180); entry["category"] = S(item, "category", 150); entry["consent"] = B(item, "consent");
                    foreach (var field in new[] { "image", "before", "after" }) if (item.ContainsKey(field)) { var url = S(item, field, 2000); if (url != "" && !url.StartsWith("/painting/assets/") && !url.StartsWith("/api/painting/media/") && !Regex.IsMatch(url, @"^https://[^\s]+$")) throw new PaintingProblem(400, "Gallery images must use uploaded images, local assets or HTTPS image URLs."); entry[field] = url; }
                    var photoId = S(entry, "photo_id");
                    if (photoId != "" && !new[] { "image", "before", "after" }.Any(field => S(entry, field) == "/api/painting/media/" + photoId)) entry.Remove("photo_id");
                    if (S(entry, "image") == "") throw new PaintingProblem(400, "Each gallery entry needs an image."); clean.Add(entry);
                }
                config["gallery"] = clean;
            }
            Put(db, tx, "config", "site", config);
            foreach (var mediaId in previousGalleryMedia) if (!GalleryReferences(config, mediaId)) RemoveMedia(db, tx, mediaId);
            var response = (JsonObject)config.DeepClone(); response["ok"] = true; return Results.Json(response);
        }
        if (route == "/admin/gallery" && method == "POST")
        {
            if (!B(input, "consent")) throw new PaintingProblem(400, "Confirm you have permission to publish this photograph."); var photo = Photos(db, tx, new JsonArray(Clone(input["photo"])))[0]!.AsObject(); var config = Need(db, tx, "config", "site"); var gallery = Array(config, "gallery"); if (gallery.Count >= 100) throw new PaintingProblem(400, "Keep up to 100 gallery photographs.");
            gallery.Add(Obj(new { id = Id(), title = S(input, "title", 180, "Decorating project"), category = S(input, "category", 150, "Interior painting"), image = "/api/painting/media/" + S(photo, "id"), photo_id = S(photo, "id"), consent = true, is_demo = false })); Put(db, tx, "config", "site", config); return Results.Json(new { ok = true, gallery = gallery.DeepClone() }, statusCode: 201);
        }
        if (parts.Length == 3 && parts[0] == "admin" && parts[1] == "gallery" && method == "DELETE")
        {
            var config = Need(db, tx, "config", "site"); var item = Array(config, "gallery").OfType<JsonObject>().FirstOrDefault(g => S(g, "id") == parts[2]) ?? throw new PaintingProblem(404, "Gallery photograph not found."); var media = S(item, "photo_id"); config["gallery"] = ToArray(Array(config, "gallery").OfType<JsonObject>().Where(g => S(g, "id") != parts[2])); Put(db, tx, "config", "site", config); if (media != "" && !GalleryReferences(config, media)) RemoveMedia(db, tx, media); return Results.Ok(new { ok = true });
        }
        if (route == "/admin/notifications" && method == "PATCH") { foreach (var notification in All(db, tx, "notification")) { notification["read"] = true; Put(db, tx, "notification", S(notification, "id"), notification); } return Results.Ok(new { ok = true }); }
        throw new PaintingProblem(404, "Endpoint not found.");
    }
    private static bool GalleryReferences(JsonObject config, string id) => Array(config, "gallery").OfType<JsonObject>().Any(g => new[] { "image", "before", "after" }.Any(field => S(g, field) == "/api/painting/media/" + id));
}
