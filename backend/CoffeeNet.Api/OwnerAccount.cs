using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;

namespace CoffeeNet.Api;

public sealed record OwnerCredentials(string Username, string PasswordHash);
public sealed record OwnerLogin(string? Username, string? Password);
public sealed record OwnerPasswordChange(string? CurrentPassword, string? NewPassword, string? ConfirmPassword);

public sealed class OwnerAccount
{
    private readonly PasswordHasher<string> hasher = new(new Microsoft.Extensions.Options.OptionsWrapper<PasswordHasherOptions>(new() { IterationCount = 210_000 }));
    private readonly string accountFile;
    private readonly object gate = new();
    private OwnerCredentials credentials = null!;
    public OwnerCredentials Credentials => Volatile.Read(ref credentials);
    public OwnerAccount(IConfiguration configuration, bool development, string directory)
    {
        accountFile = Path.Combine(directory, "admin-account.json");
        if (File.Exists(accountFile))
        {
            credentials = JsonSerializer.Deserialize<OwnerCredentials>(File.ReadAllText(accountFile)) ?? throw new InvalidOperationException("The owner account file is invalid.");
            return;
        }
        var username = configuration["Admin:Username"] ?? "owner";
        var hash = configuration["Admin:PasswordHash"];
        var password = configuration["Admin:Password"];
        if (!string.IsNullOrEmpty(password))
        {
            if (password.Length < 8) throw new InvalidOperationException("The owner password must contain at least 8 characters.");
            hash = hasher.HashPassword(username, password);
        }
        if (!string.IsNullOrEmpty(hash)) credentials = new(username, hash);
        else if (development)
        {
                password = Convert.ToHexString(RandomNumberGenerator.GetBytes(24));
                credentials = new(username, hasher.HashPassword(username, password));
                File.WriteAllText(accountFile, JsonSerializer.Serialize(Credentials));
                File.WriteAllText(Path.Combine(directory, "admin-login.txt"), $"Username: {username}\nPassword: {password}\nKeep this file private.\n");
        }
        else throw new InvalidOperationException("Configure Admin__Username and Admin__PasswordHash (or Admin__Password) before starting the server.");
    }
    public bool Verify(OwnerLogin login)
    {
        if (login.Password is null || login.Password.Length > 512 || login.Username?.Length > 100) return false;
        // Check the password even for a wrong username to avoid a quick username oracle.
        var account = Credentials;
        var valid = hasher.VerifyHashedPassword(account.Username, account.PasswordHash, login.Password) != PasswordVerificationResult.Failed;
        return valid && login.Username == account.Username;
    }

    public bool ChangePassword(OwnerPasswordChange change)
    {
        lock (gate)
        {
            if (!Verify(new(Credentials.Username, change.CurrentPassword))) return false;
            var updated = new OwnerCredentials(Credentials.Username, hasher.HashPassword(Credentials.Username, change.NewPassword!));
            var temporary = accountFile + "." + Guid.NewGuid().ToString("N") + ".tmp";
            try
            {
                File.WriteAllText(temporary, JsonSerializer.Serialize(updated));
                File.Move(temporary, accountFile, true);
                Volatile.Write(ref credentials, updated);
            }
            finally { if (File.Exists(temporary)) File.Delete(temporary); }
            return true;
        }
    }
}

