using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Data.Sqlite;

namespace CoffeeNet.Api;

public sealed class QuoteStore
{
    private readonly string connectionString;
    public QuoteStore(string directory)
    {
        Directory.CreateDirectory(directory);
        connectionString = new SqliteConnectionStringBuilder { DataSource = Path.Combine(directory, "coffeenet.db"), DefaultTimeout = 15 }.ToString();
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = """
            PRAGMA journal_mode=WAL;
            CREATE TABLE IF NOT EXISTS quotes (
                id TEXT PRIMARY KEY, created_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new',
                email TEXT NOT NULL, message TEXT NOT NULL, business_json TEXT NOT NULL, fingerprint TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS quotes_created ON quotes(created_at DESC);
            CREATE TABLE IF NOT EXISTS call_bookings (slot_utc TEXT PRIMARY KEY, request_id TEXT NOT NULL UNIQUE);
            CREATE TABLE IF NOT EXISTS call_availability (slot_utc TEXT PRIMARY KEY, minutes INTEGER NOT NULL);
            CREATE TABLE IF NOT EXISTS booking_email_outbox (
                request_id TEXT PRIMARY KEY, created_at TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
                next_attempt_at TEXT NOT NULL, sent_at TEXT, last_error TEXT
            );
            CREATE INDEX IF NOT EXISTS booking_email_pending ON booking_email_outbox(sent_at, next_attempt_at);
            """;
        command.ExecuteNonQuery();
        // Add the design reference without rewriting or losing existing enquiries.
        command.CommandText = "SELECT COUNT(*) FROM pragma_table_info('quotes') WHERE name = 'template_id'";
        if (Convert.ToInt32(command.ExecuteScalar()) == 0)
        {
            command.CommandText = "ALTER TABLE quotes ADD COLUMN template_id TEXT NOT NULL DEFAULT 'business-one-page-v1'";
            command.ExecuteNonQuery();
        }
    }

    private SqliteConnection Open()
    {
        var connection = new SqliteConnection(connectionString);
        connection.Open();
        return connection;
    }

    // A stable request ID makes retries safe after a lost response. A fingerprint
    // prevents reuse of that ID for different content.
    public bool Save(QuoteRequest request)
    {
        using var connection = Open();
        using var transaction = connection.BeginTransaction();
        using var check = connection.CreateCommand();
        check.Transaction = transaction;
        check.CommandText = "SELECT EXISTS(SELECT 1 FROM quotes WHERE id = $id)";
        check.Parameters.AddWithValue("$id", request.RequestId.ToString());
        var existed = Convert.ToInt32(check.ExecuteScalar()) != 0;
        if (!SaveCore(request, connection, transaction)) return false;
        if (!existed) QueueOwnerEmail(request.RequestId, connection, transaction);
        transaction.Commit();
        return true;
    }

    private static void QueueOwnerEmail(Guid id, SqliteConnection connection, SqliteTransaction transaction)
    {
        using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = "INSERT INTO booking_email_outbox(request_id, created_at, next_attempt_at) VALUES($id, $now, $now) ON CONFLICT(request_id) DO NOTHING";
        command.Parameters.AddWithValue("$id", id.ToString());
        command.Parameters.AddWithValue("$now", DateTimeOffset.UtcNow.ToString("O"));
        command.ExecuteNonQuery();
    }

    private bool SaveCore(QuoteRequest request, SqliteConnection connection, SqliteTransaction? transaction = null)
    {
        var businessJson = JsonSerializer.Serialize(request.Business!.Normalized(), AppJson.Options);
        var email = request.Email!.Trim();
        var message = request.Message?.Trim() ?? "";
        var template = request.DesignId ?? "business-one-page-v1";
        var fingerprintSource = template == "business-one-page-v1"
            ? JsonSerializer.Serialize(new { email, message, businessJson })
            : JsonSerializer.Serialize(new { email, message, businessJson, template });
        var fingerprint = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(fingerprintSource)));
        using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = """
            INSERT INTO quotes(id, created_at, email, message, business_json, fingerprint, template_id)
            VALUES($id, $created, $email, $message, $business, $fingerprint, $template)
            ON CONFLICT(id) DO NOTHING;
            SELECT fingerprint FROM quotes WHERE id = $id;
            """;
        command.Parameters.AddWithValue("$id", request.RequestId.ToString());
        command.Parameters.AddWithValue("$created", DateTimeOffset.UtcNow.ToString("O"));
        command.Parameters.AddWithValue("$email", email);
        command.Parameters.AddWithValue("$message", message);
        command.Parameters.AddWithValue("$business", businessJson);
        command.Parameters.AddWithValue("$fingerprint", fingerprint);
        command.Parameters.AddWithValue("$template", template);
        return (string?)command.ExecuteScalar() == fingerprint;
    }

    public HashSet<string> BookedCallSlots()
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = "SELECT slot_utc FROM call_bookings";
        using var reader = command.ExecuteReader();
        var slots = new HashSet<string>();
        while (reader.Read()) slots.Add(reader.GetString(0));
        return slots;
    }

    public IReadOnlyList<AvailableCall> CallSlots()
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = "SELECT a.slot_utc, a.minutes, b.request_id FROM call_availability a LEFT JOIN call_bookings b ON a.slot_utc = b.slot_utc WHERE a.slot_utc > $now ORDER BY a.slot_utc LIMIT 1000";
        command.Parameters.AddWithValue("$now", DateTimeOffset.UtcNow.ToString("O"));
        using var reader = command.ExecuteReader();
        var slots = new List<AvailableCall>();
        while (reader.Read()) slots.Add(new(reader.GetString(0), reader.GetInt32(1), !reader.IsDBNull(2)));
        return slots;
    }

    public bool AddCallSlot(string slot, int minutes) => AddCallSlots([new AvailableCall(slot, minutes, false)], out _, out _);

    public bool AddCallSlots(IReadOnlyList<AvailableCall> slots, out int added, out int skipped)
    {
        added = 0; skipped = 0;
        using var connection = Open();
        using var transaction = connection.BeginTransaction();
        using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = "SELECT slot_utc, minutes FROM call_availability";
        var existing = new List<AvailableCall>();
        using (var reader = command.ExecuteReader())
            while (reader.Read()) existing.Add(new(reader.GetString(0), reader.GetInt32(1), false));
        var pending = new List<AvailableCall>();
        foreach (var candidate in slots)
        {
            if (existing.Any(item => item.Slot == candidate.Slot && item.Minutes == candidate.Minutes)) { skipped++; continue; }
            var start = DateTimeOffset.Parse(candidate.Slot);
            if (existing.Concat(pending).Any(item => start < DateTimeOffset.Parse(item.Slot).AddMinutes(item.Minutes) && start.AddMinutes(candidate.Minutes) > DateTimeOffset.Parse(item.Slot))) return false;
            pending.Add(candidate);
        }
        command.CommandText = "INSERT INTO call_availability(slot_utc, minutes) VALUES($slot, $minutes)";
        foreach (var candidate in pending)
        {
            command.Parameters.Clear();
            command.Parameters.AddWithValue("$slot", candidate.Slot);
            command.Parameters.AddWithValue("$minutes", candidate.Minutes);
            command.ExecuteNonQuery();
        }
        transaction.Commit();
        added = pending.Count;
        return true;
    }

    public bool RemoveCallSlot(string slot)
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = "DELETE FROM call_availability WHERE slot_utc = $slot AND NOT EXISTS(SELECT 1 FROM call_bookings WHERE slot_utc = $slot)";
        command.Parameters.AddWithValue("$slot", slot);
        return command.ExecuteNonQuery() == 1;
    }

    public bool BookCall(string slot, int minutes, QuoteRequest request)
    {
        using var connection = Open();
        using var transaction = connection.BeginTransaction();
        using var command = connection.CreateCommand();
        command.Transaction = transaction;
        command.CommandText = "SELECT minutes FROM call_availability WHERE slot_utc = $slot";
        command.Parameters.AddWithValue("$slot", slot);
        var currentMinutes = command.ExecuteScalar();
        if (currentMinutes is null || Convert.ToInt32(currentMinutes) != minutes) return false;
        command.CommandText = "SELECT slot_utc FROM call_bookings WHERE request_id = $id";
        command.Parameters.AddWithValue("$id", request.RequestId.ToString());
        var existing = command.ExecuteScalar() as string;
        if (existing is not null)
        {
            if (existing != slot || !SaveCore(request, connection, transaction)) return false;
            transaction.Commit();
            return true;
        }
        command.CommandText = "INSERT INTO call_bookings(slot_utc, request_id) VALUES($slot, $id)";
        try { command.ExecuteNonQuery(); }
        catch (SqliteException error) when (error.SqliteErrorCode == 19) { return false; }
        if (!SaveCore(request, connection, transaction)) return false;
        QueueOwnerEmail(request.RequestId, connection, transaction);
        transaction.Commit();
        return true;
    }

    public BookingEmail? NextBookingEmail()
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = """
            SELECT o.request_id, o.attempts, q.email, q.message, b.slot_utc, a.minutes, q.template_id, q.business_json
            FROM booking_email_outbox o
            JOIN quotes q ON q.id = o.request_id
            LEFT JOIN call_bookings b ON b.request_id = o.request_id
            LEFT JOIN call_availability a ON a.slot_utc = b.slot_utc
            WHERE o.sent_at IS NULL AND o.next_attempt_at <= $now
            ORDER BY o.next_attempt_at, o.created_at LIMIT 1
            """;
        command.Parameters.AddWithValue("$now", DateTimeOffset.UtcNow.ToString("O"));
        using var reader = command.ExecuteReader();
        return reader.Read() ? new(reader.GetString(0), reader.GetInt32(1), reader.GetString(2), reader.GetString(3),
            reader.IsDBNull(4) ? null : reader.GetString(4), reader.IsDBNull(5) ? 0 : reader.GetInt32(5),
            reader.GetString(6), JsonSerializer.Deserialize<Business>(reader.GetString(7), AppJson.Options)) : null;
    }

    public void RecordBookingEmail(string id, bool sent, string? error = null, int retrySeconds = 60)
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = """
            UPDATE booking_email_outbox SET attempts = attempts + 1,
                sent_at = $sent, last_error = $error, next_attempt_at = $next
            WHERE request_id = $id AND sent_at IS NULL
            """;
        command.Parameters.AddWithValue("$id", id);
        command.Parameters.AddWithValue("$sent", sent ? DateTimeOffset.UtcNow.ToString("O") : DBNull.Value);
        command.Parameters.AddWithValue("$error", (object?)error ?? DBNull.Value);
        command.Parameters.AddWithValue("$next", DateTimeOffset.UtcNow.AddSeconds(retrySeconds).ToString("O"));
        command.ExecuteNonQuery();
    }

    public object BookingEmailStatus(bool configured)
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = """
            SELECT COUNT(*), COALESCE(SUM(sent_at IS NOT NULL), 0),
                COALESCE(SUM(sent_at IS NULL AND attempts > 0), 0) FROM booking_email_outbox
            """;
        using var reader = command.ExecuteReader();
        reader.Read();
        var total = reader.GetInt64(0);
        var sent = reader.GetInt64(1);
        return new { configured, recipient = BookingEmailSender.Recipient, pending = total - sent, sent, retrying = reader.GetInt64(2) };
    }

    public IReadOnlyList<SavedQuote> List(int offset)
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = "SELECT id, created_at, status, email, message, business_json, template_id FROM quotes WHERE template_id <> 'painting-v1' ORDER BY created_at DESC, id DESC LIMIT 25 OFFSET $offset";
        command.Parameters.AddWithValue("$offset", offset);
        using var reader = command.ExecuteReader();
        var results = new List<SavedQuote>();
        while (reader.Read()) results.Add(new(reader.GetString(0), reader.GetString(1), reader.GetString(2), reader.GetString(3), reader.GetString(4), JsonSerializer.Deserialize<Business>(reader.GetString(5), AppJson.Options)!, reader.GetString(6)));
        return results;
    }

    public bool UpdateStatus(Guid id, string status)
    {
        using var connection = Open();
        using var command = connection.CreateCommand();
        command.CommandText = "UPDATE quotes SET status = $status WHERE id = $id";
        command.Parameters.AddWithValue("$status", status);
        command.Parameters.AddWithValue("$id", id.ToString());
        return command.ExecuteNonQuery() == 1;
    }
}
