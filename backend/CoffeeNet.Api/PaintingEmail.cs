using System.Net;
using System.Security.Cryptography;
using System.Text.Json;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.AspNetCore.DataProtection;
using MimeKit;

namespace CoffeeNet.Api;

public sealed record PaintingEmailUpdate(bool Enabled, string? AppPassword);
public sealed record PaintingEmailJob(string Id, int Attempts, string Reference, string Name, string Email, string Phone, string Service, string Description, string Address);

public sealed class PaintingEmailSettings
{
    public const string Sender = "coffenetad@gmail.com";
    public const string Recipient = "mtavana24@gmail.com";
    private readonly object gate = new();
    private readonly string path;
    private readonly IDataProtector protector;
    private readonly IConfiguration config;
    private StoredEmailSettings saved;
    public bool TestRelay { get; }
    public string Host { get; }
    public int Port { get; }
    public string AdminUrl { get; }
    public PaintingEmailSettings(IConfiguration config, IHostEnvironment environment)
    {
        this.config = config;
        var directory = Path.GetFullPath(config["DataDirectory"] ?? Path.Combine(environment.ContentRootPath, "App_Data"));
        var keys = new DirectoryInfo(Path.Combine(directory, "painting-email-keys"));
        protector = DataProtectionProvider.Create(keys, builder =>
        {
            builder.SetApplicationName("Coffeenet.PaintingEmail");
            if (OperatingSystem.IsWindows()) builder.ProtectKeysWithDpapi();
        }).CreateProtector("GmailAppPassword.v1");
        path = Path.Combine(directory, "painting-email.json");
        saved = File.Exists(path) ? JsonSerializer.Deserialize<StoredEmailSettings>(File.ReadAllText(path)) ?? new() : new();
        Host = config["PaintingEmail:Host"] ?? "smtp.gmail.com";
        Port = config.GetValue("PaintingEmail:Port", 587);
        TestRelay = environment.IsEnvironment("Testing") && config["PaintingEmail:Security"] == "None"
            && (Host == "localhost" || IPAddress.TryParse(Host, out var address) && IPAddress.IsLoopback(address));
        // Real delivery is always authenticated Gmail SMTP with certificate validation.
        if (!TestRelay) { Host = "smtp.gmail.com"; Port = 587; }
        var publicBase = config["PaintingEmail:PublicBaseUrl"] ?? (environment.IsDevelopment() ? "http://localhost:5173" : "https://coffeenet.uk");
        if (!Uri.TryCreate(publicBase, UriKind.Absolute, out var publicUri) || publicUri.Scheme != "https" && !(publicUri.Scheme == "http" && publicUri.IsLoopback))
            throw new InvalidOperationException("Use HTTPS or a loopback URL for PaintingEmail:PublicBaseUrl.");
        AdminUrl = publicBase.TrimEnd('/') + "/painting/admin/enquiries";
    }
    private string EnvironmentPassword => config["PaintingEmail:Password"] ??
        (string.Equals(config["BookingEmail:Username"], Sender, StringComparison.OrdinalIgnoreCase) ? config["BookingEmail:Password"] ?? "" : "");
    public bool Enabled { get { lock(gate) return saved.Enabled ?? config.GetValue("PaintingEmail:Enabled", true); } }
    public bool HasCredential { get { lock(gate) return saved.ProtectedPassword.Length > 0 || !string.IsNullOrWhiteSpace(EnvironmentPassword); } }
    public bool IsConfigured => Enabled && (HasCredential || TestRelay);
    public object View() { lock(gate) return new { enabled = Enabled, configured = IsConfigured, hasCredential = HasCredential, sender = Sender, recipient = Recipient, lastTestAt = saved.LastTestAt, lastTestAccepted = saved.LastTestAccepted }; }
    public string Password()
    {
        lock(gate) return saved.ProtectedPassword.Length > 0 ? protector.Unprotect(saved.ProtectedPassword) : EnvironmentPassword;
    }
    public void Update(PaintingEmailUpdate update)
    {
        var password = update.AppPassword?.Replace(" ", "").Trim() ?? "";
        if (password.Length > 0 && (password.Length < 16 || password.Length > 128 || password.Any(char.IsControl)))
            throw new PaintingProblem(400, "Enter the Google app password, not your normal Gmail password.");
        lock(gate)
        {
            if (update.Enabled && password.Length == 0 && !HasCredential && !TestRelay) throw new PaintingProblem(400, "Enter the Google app password to enable email alerts.");
            saved = saved with { Enabled = update.Enabled, ProtectedPassword = password.Length > 0 ? protector.Protect(password) : saved.ProtectedPassword,
                LastTestAt = password.Length > 0 ? null : saved.LastTestAt, LastTestAccepted = password.Length > 0 ? null : saved.LastTestAccepted };
            Persist();
        }
    }
    public void RecordTest(bool accepted) { lock(gate) { saved = saved with { LastTestAt = DateTimeOffset.UtcNow.ToString("O"), LastTestAccepted = accepted }; Persist(); } }
    private void Persist()
    {
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        var temporary = path + ".tmp"; File.WriteAllText(temporary, JsonSerializer.Serialize(saved));
        if (!OperatingSystem.IsWindows()) File.SetUnixFileMode(temporary, UnixFileMode.UserRead | UnixFileMode.UserWrite);
        File.Move(temporary, path, true);
    }
    private sealed record StoredEmailSettings(bool? Enabled = null, string ProtectedPassword = "", string? LastTestAt = null, bool? LastTestAccepted = null);
}

public sealed class PaintingEmailSender(PaintingEmailSettings settings)
{
    public Task SendAsync(PaintingEmailJob job, CancellationToken token) => SendMessageAsync(
        "painting-quote-" + job.Id,
        "MT decoration: new quote request — " + job.Reference,
        $"A new painting and decorating quote request has been saved.\n\nReference: {job.Reference}\nCustomer: {job.Name}\nEmail: {job.Email}\nTelephone: {job.Phone}\nService: {job.Service}\nLocation: {job.Address}\n\nWork requested:\n{job.Description}\n\nReview the request and its photographs in the private workspace:\n{settings.AdminUrl}?q={Uri.EscapeDataString(job.Reference)}\n\nThis is a business notification. No message has been sent to the customer.", job.Email, token);
    public Task SendTestAsync(CancellationToken token) => SendMessageAsync("painting-test-" + Guid.NewGuid().ToString("N"),
        "TEST — MT decoration quote email notifications",
        $"This is a setup test for MT decoration quote request alerts.\n\nFrom: {PaintingEmailSettings.Sender}\nTo: {PaintingEmailSettings.Recipient}\n\nNew customer quote requests will be saved in the private workspace and queued for delivery to this address.\n{settings.AdminUrl}\n\nThis test does not create a customer request or booking.", "", token);
    private async Task SendMessageAsync(string id, string subject, string text, string replyTo, CancellationToken token)
    {
        if (!settings.IsConfigured) throw new InvalidOperationException("Painting email is not configured.");
        var message = new MimeMessage { MessageId = id + "@coffeenet.uk", Date = DateTimeOffset.UtcNow, Subject = subject,
            Body = new TextPart("plain") { Text = text, ContentTransferEncoding = ContentEncoding.Base64 } };
        message.From.Add(new MailboxAddress("MT decoration · CoffeeNet", PaintingEmailSettings.Sender));
        message.To.Add(MailboxAddress.Parse(PaintingEmailSettings.Recipient));
        if (MailboxAddress.TryParse(replyTo, out var customer)) message.ReplyTo.Add(customer);
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(token); timeout.CancelAfter(TimeSpan.FromSeconds(30));
        using var client = new SmtpClient { Timeout = 30_000 };
        var password = settings.HasCredential ? settings.Password() : "";
        await client.ConnectAsync(settings.Host, settings.Port, settings.TestRelay ? SecureSocketOptions.None : SecureSocketOptions.StartTls, timeout.Token);
        if (!settings.TestRelay) await client.AuthenticateAsync(PaintingEmailSettings.Sender, password, timeout.Token);
        await client.SendAsync(message, timeout.Token);
        try { await client.DisconnectAsync(true, timeout.Token); } catch { /* DATA acceptance is the delivery boundary. */ }
    }
}

public sealed class PaintingEmailWorker(PaintingStore store, PaintingEmailSettings settings, PaintingEmailSender sender,
    IHostEnvironment environment, ILogger<PaintingEmailWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken token)
    {
        while (!token.IsCancellationRequested)
        {
            try
            {
                var job = settings.IsConfigured ? store.NextQuoteEmail() : null;
                if (job is null) { await Task.Delay(environment.IsEnvironment("Testing") ? 150 : 5000, token); continue; }
                try { await sender.SendAsync(job, token); store.RecordQuoteEmail(job.Id, true); logger.LogInformation("Painting quote notification accepted for {Reference}.", job.Reference); }
                catch (OperationCanceledException) when (token.IsCancellationRequested) { break; }
                catch (Exception error)
                {
                    var category = error is SmtpCommandException command ? $"SmtpStatus{(int)command.StatusCode}" : error.GetType().Name;
                    store.RecordQuoteEmail(job.Id, false, category, environment.IsEnvironment("Testing") ? 1 : Math.Min(3600, 60 * (1 << Math.Min(job.Attempts, 6))));
                    logger.LogWarning("Painting quote notification {Reference} failed ({Category}); retry scheduled.", job.Reference, category);
                }
            }
            catch (OperationCanceledException) when (token.IsCancellationRequested) { break; }
            catch (Exception error)
            {
                logger.LogWarning("Painting email queue unavailable ({Category}); retrying shortly.", error.GetType().Name);
                try { await Task.Delay(5000, token); } catch (OperationCanceledException) when (token.IsCancellationRequested) { break; }
            }
        }
    }
}

public static class PaintingEmailEndpoints
{
    public static void MapPaintingEmail(this WebApplication app)
    {
        app.MapGet("/api/painting/admin/email-notifications", (PaintingStore store, PaintingEmailSettings settings) => Results.Ok(new { delivery = settings.View(), queue = store.QuoteEmailStatus() }))
            .RequireAuthorization("PaintingAccess").RequireRateLimiting("admin");
        app.MapPatch("/api/painting/admin/email-notifications", (PaintingEmailUpdate update, PaintingEmailSettings settings) =>
        {
            try { settings.Update(update); return Results.Ok(settings.View()); }
            catch (PaintingProblem error) { return Results.Json(new { error = error.Message }, statusCode: error.Status); }
        }).RequireAuthorization("CoffeeNetOwner").RequireRateLimiting("admin");
        app.MapPost("/api/painting/admin/email-notifications/test", async (PaintingEmailSettings settings, PaintingEmailSender sender, CancellationToken token) =>
        {
            if (!settings.IsConfigured) return Results.Json(new { error = "Save and enable the Gmail app password first." }, statusCode: 400);
            try { await sender.SendTestAsync(token); settings.RecordTest(true); return Results.Ok(new { accepted = true }); }
            catch (OperationCanceledException) when (token.IsCancellationRequested) { return Results.StatusCode(499); }
            catch { settings.RecordTest(false); return Results.Json(new { error = "Gmail did not accept the test email. Check the app password and try again." }, statusCode: 502); }
        }).RequireAuthorization("CoffeeNetOwner").RequireRateLimiting("admin");
    }
}
