using System.Security.Claims;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.Options;

namespace CoffeeNet.Api;

public sealed record LoginSession(DateTimeOffset ExpiresAt, string Subject);
public sealed record PaintingUser(string Id, string Username, string DisplayName, string PasswordHash, bool Enabled, bool MustChangePassword, string CreatedAt, string UpdatedAt);
public sealed record AddPaintingUser(string? Username, string? DisplayName, string? TemporaryPassword);
public sealed record UpdatePaintingUser(string? DisplayName, bool? Enabled, string? TemporaryPassword);
public sealed record PaintingUserView(string Id, string Username, string DisplayName, bool Enabled, bool MustChangePassword, string CreatedAt, string UpdatedAt)
{
    public static PaintingUserView From(PaintingUser user) => new(user.Id, user.Username, user.DisplayName, user.Enabled, user.MustChangePassword, user.CreatedAt, user.UpdatedAt);
}

public sealed class PaintingUsers
{
    private readonly string connectionString;
    private readonly object gate = new();
    private readonly PasswordHasher<string> hasher = new(new OptionsWrapper<PasswordHasherOptions>(new() { IterationCount = 210_000 }));
    private readonly string dummyHash;
    public PaintingUsers(string directory)
    {
        connectionString = new SqliteConnectionStringBuilder { DataSource = Path.Combine(directory, "coffeenet.db"), DefaultTimeout = 15 }.ToString();
        dummyHash = hasher.HashPassword("unknown", Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(32)));
        using var db = Open(); using var command = db.CreateCommand();
        command.CommandText = """
            CREATE TABLE IF NOT EXISTS painting_users (
                id TEXT PRIMARY KEY, username TEXT NOT NULL, normalized_username TEXT NOT NULL UNIQUE,
                display_name TEXT NOT NULL, password_hash TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 1,
                must_change_password INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
            );
            """;
        command.ExecuteNonQuery();
    }
    private SqliteConnection Open() { var db = new SqliteConnection(connectionString); db.Open(); return db; }
    private static string Normalize(string username) => username.Trim().ToUpperInvariant();
    private static PaintingUser Read(SqliteDataReader reader) => new(reader.GetString(0), reader.GetString(1), reader.GetString(2), reader.GetString(3), reader.GetBoolean(4), reader.GetBoolean(5), reader.GetString(6), reader.GetString(7));
    private const string Columns = "id,username,display_name,password_hash,enabled,must_change_password,created_at,updated_at";
    private PaintingUser? Find(string column, string value)
    {
        using var db = Open(); using var command = db.CreateCommand();
        command.CommandText = $"SELECT {Columns} FROM painting_users WHERE {column}=$value"; command.Parameters.AddWithValue("$value", value);
        using var reader = command.ExecuteReader(); return reader.Read() ? Read(reader) : null;
    }
    public PaintingUser? Get(string id) => Find("id", id);
    public IReadOnlyList<PaintingUserView> List()
    {
        using var db = Open(); using var command = db.CreateCommand(); command.CommandText = $"SELECT {Columns} FROM painting_users ORDER BY created_at,username";
        using var reader = command.ExecuteReader(); var result = new List<PaintingUserView>(); while (reader.Read()) result.Add(PaintingUserView.From(Read(reader))); return result;
    }
    public PaintingUser? Verify(OwnerLogin login)
    {
        if (login.Password is null || login.Password.Length > 512 || login.Username?.Length > 80) return null;
        var user = Find("normalized_username", Normalize(login.Username ?? ""));
        var valid = hasher.VerifyHashedPassword(user?.Username ?? "unknown", user?.PasswordHash ?? dummyHash, login.Password) != PasswordVerificationResult.Failed;
        return valid && user is { Enabled: true } ? user : null;
    }
    public static void ValidatePassword(string? password)
    {
        if (password is null || password.Length < 8 || password.Length > 512) throw new PaintingProblem(400, "Choose a temporary password between 8 and 512 characters.");
    }
    private static string ValidName(string? name)
    {
        name = name?.Trim(); if (string.IsNullOrEmpty(name) || name.Length > 100) throw new PaintingProblem(400, "Enter a name of up to 100 characters."); return name;
    }
    public PaintingUserView Create(AddPaintingUser input, string ownerUsername)
    {
        var username = input.Username?.Trim() ?? ""; var name = ValidName(input.DisplayName); ValidatePassword(input.TemporaryPassword);
        if (!Regex.IsMatch(username, @"^[A-Za-z0-9][A-Za-z0-9._@+-]{2,79}$")) throw new PaintingProblem(400, "Use a username of 3–80 letters, numbers or . _ @ + - characters.");
        if (Normalize(username) == Normalize(ownerUsername)) throw new PaintingProblem(409, "This username belongs to the CoffeeNet owner. Choose a different one.");
        lock (gate)
        {
            using var db = Open(); using var count = db.CreateCommand(); count.CommandText = "SELECT COUNT(*) FROM painting_users";
            if (Convert.ToInt32(count.ExecuteScalar()) >= 50) throw new PaintingProblem(400, "Keep up to 50 team accounts. Remove unused accounts before adding another.");
            var id = Guid.NewGuid().ToString("N"); var now = DateTimeOffset.UtcNow.ToString("O"); var hash = hasher.HashPassword(username, input.TemporaryPassword!);
            using var command = db.CreateCommand(); command.CommandText = """
                INSERT INTO painting_users(id,username,normalized_username,display_name,password_hash,enabled,must_change_password,created_at,updated_at)
                VALUES($id,$username,$normalized,$name,$hash,1,1,$now,$now)
                """;
            command.Parameters.AddWithValue("$id", id); command.Parameters.AddWithValue("$username", username); command.Parameters.AddWithValue("$normalized", Normalize(username));
            command.Parameters.AddWithValue("$name", name); command.Parameters.AddWithValue("$hash", hash); command.Parameters.AddWithValue("$now", now);
            try { command.ExecuteNonQuery(); } catch (SqliteException error) when (error.SqliteErrorCode == 19) { throw new PaintingProblem(409, "This username is already in use. Choose a different one."); }
            return new(id, username, name, true, true, now, now);
        }
    }
    public PaintingUserView Update(string id, UpdatePaintingUser input)
    {
        lock (gate)
        {
            var user = Get(id) ?? throw new PaintingProblem(404, "This team account was not found.");
            var name = input.DisplayName is null ? user.DisplayName : ValidName(input.DisplayName);
            if (input.TemporaryPassword is not null) ValidatePassword(input.TemporaryPassword);
            var hash = input.TemporaryPassword is null ? user.PasswordHash : hasher.HashPassword(user.Username, input.TemporaryPassword);
            var changed = user with { DisplayName = name, Enabled = input.Enabled ?? user.Enabled, PasswordHash = hash, MustChangePassword = input.TemporaryPassword is not null || user.MustChangePassword, UpdatedAt = DateTimeOffset.UtcNow.ToString("O") };
            Save(changed); return PaintingUserView.From(changed);
        }
    }
    private void Save(PaintingUser user)
    {
        using var db = Open(); using var command = db.CreateCommand();
        command.CommandText = "UPDATE painting_users SET display_name=$name,password_hash=$hash,enabled=$enabled,must_change_password=$change,updated_at=$now WHERE id=$id";
        command.Parameters.AddWithValue("$name", user.DisplayName); command.Parameters.AddWithValue("$hash", user.PasswordHash); command.Parameters.AddWithValue("$enabled", user.Enabled);
        command.Parameters.AddWithValue("$change", user.MustChangePassword); command.Parameters.AddWithValue("$now", user.UpdatedAt); command.Parameters.AddWithValue("$id", user.Id); command.ExecuteNonQuery();
    }
    public bool ChangePassword(string id, OwnerPasswordChange change)
    {
        lock (gate)
        {
            var user = Get(id);
            if (user is not { Enabled: true } || change.CurrentPassword is null || change.CurrentPassword.Length > 512) return false;
            if (hasher.VerifyHashedPassword(user.Username, user.PasswordHash, change.CurrentPassword) == PasswordVerificationResult.Failed) return false;
            Save(user with { PasswordHash = hasher.HashPassword(user.Username, change.NewPassword!), MustChangePassword = false, UpdatedAt = DateTimeOffset.UtcNow.ToString("O") });
            return true;
        }
    }
    public void Delete(string id)
    {
        lock (gate)
        {
            using var db = Open(); using var command = db.CreateCommand(); command.CommandText = "DELETE FROM painting_users WHERE id=$id"; command.Parameters.AddWithValue("$id", id);
            if (command.ExecuteNonQuery() == 0) throw new PaintingProblem(404, "This team account was not found.");
        }
    }
}

public static class PaintingUserEndpoints
{
    public static void MapPaintingUsers(this WebApplication app, Action<string> revokeUserSessions)
    {
        static IResult Problem(PaintingProblem problem) => Results.Json(new { error = problem.Message }, statusCode: problem.Status);
        static bool Secure(HttpContext context, IHostEnvironment environment) => environment.IsDevelopment() || environment.IsEnvironment("Testing") || context.Request.IsHttps;
        var group = app.MapGroup("/api/painting/admin/users").RequireAuthorization("CoffeeNetOwner").RequireRateLimiting("admin");
        group.MapGet("", (PaintingUsers users, OwnerAccount owner) => Results.Ok(new { ownerUsername = owner.Credentials.Username, users = users.List() }));
        group.MapPost("", (AddPaintingUser input, PaintingUsers users, OwnerAccount owner, HttpContext context, IHostEnvironment environment) =>
        {
            if (!Secure(context, environment)) return Results.BadRequest(new { error = "Use HTTPS to create an account." });
            try { return Results.Json(new { ok = true, user = users.Create(input, owner.Credentials.Username) }, statusCode: 201); } catch (PaintingProblem problem) { return Problem(problem); }
        });
        group.MapPatch("/{id:guid}", (Guid id, UpdatePaintingUser input, PaintingUsers users, HttpContext context, IHostEnvironment environment) =>
        {
            if (input.TemporaryPassword is not null && !Secure(context, environment)) return Results.BadRequest(new { error = "Use HTTPS to reset a password." });
            try
            {
                var key = id.ToString("N"); var user = users.Update(key, input);
                if (input.Enabled is not null || input.TemporaryPassword is not null) revokeUserSessions("painting:" + key);
                return Results.Ok(new { ok = true, user });
            }
            catch (PaintingProblem problem) { return Problem(problem); }
        });
        group.MapDelete("/{id:guid}", (Guid id, PaintingUsers users) =>
        {
            try { var key = id.ToString("N"); users.Delete(key); revokeUserSessions("painting:" + key); return Results.Ok(new { ok = true }); }
            catch (PaintingProblem problem) { return Problem(problem); }
        });
    }
}
