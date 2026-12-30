using System.Text.Json.Nodes;
using Microsoft.Data.Sqlite;

namespace CoffeeNet.Api;

public sealed partial class PaintingStore
{
    private static void QueueQuoteEmail(SqliteConnection db, SqliteTransaction tx, string id)
    {
        using var command = db.CreateCommand(); command.Transaction = tx;
        command.CommandText = "INSERT INTO painting_email_outbox(enquiry_id,created_at,next_attempt_at) VALUES($id,$now,$now) ON CONFLICT(enquiry_id) DO NOTHING";
        command.Parameters.AddWithValue("$id", id); command.Parameters.AddWithValue("$now", Now()); command.ExecuteNonQuery();
    }
    public PaintingEmailJob? NextQuoteEmail()
    {
        lock(gate)
        {
            using var db = Open(); using var command = db.CreateCommand();
            command.CommandText = """
                SELECT o.enquiry_id,o.attempts,r.body FROM painting_email_outbox o
                JOIN painting_records r ON r.kind='enquiry' AND r.id=o.enquiry_id
                WHERE o.sent_at IS NULL AND o.next_attempt_at <= $now ORDER BY o.next_attempt_at,o.created_at LIMIT 1
                """;
            command.Parameters.AddWithValue("$now", Now()); using var reader = command.ExecuteReader();
            if (!reader.Read()) return null; var r = JsonNode.Parse(reader.GetString(2))!.AsObject();
            return new(reader.GetString(0),reader.GetInt32(1),S(r,"reference"),S(r,"name"),S(r,"email"),S(r,"phone"),S(r,"service"),S(r,"description",10000),S(r,"address"));
        }
    }
    public void RecordQuoteEmail(string id, bool sent, string? error = null, int retrySeconds = 60)
    {
        lock(gate)
        {
            using var db = Open(); using var command = db.CreateCommand();
            command.CommandText = "UPDATE painting_email_outbox SET attempts=attempts+1,sent_at=$sent,last_error=$error,next_attempt_at=$next WHERE enquiry_id=$id AND sent_at IS NULL";
            command.Parameters.AddWithValue("$id",id); command.Parameters.AddWithValue("$sent",sent?Now():DBNull.Value);
            command.Parameters.AddWithValue("$error",(object?)error??DBNull.Value); command.Parameters.AddWithValue("$next",DateTimeOffset.UtcNow.AddSeconds(retrySeconds).ToString("O")); command.ExecuteNonQuery();
        }
    }
    public object QuoteEmailStatus()
    {
        lock(gate)
        {
            using var db = Open(); using var command = db.CreateCommand();
            command.CommandText = "SELECT COUNT(*),COALESCE(SUM(sent_at IS NOT NULL),0),COALESCE(SUM(sent_at IS NULL AND attempts>0),0) FROM painting_email_outbox";
            using var reader = command.ExecuteReader(); reader.Read(); var sent = reader.GetInt64(1);
            return new { pending=reader.GetInt64(0)-sent, sent, retrying=reader.GetInt64(2) };
        }
    }
}
