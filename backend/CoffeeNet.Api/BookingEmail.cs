using System.Globalization;
using System.Net;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;

namespace CoffeeNet.Api;

public sealed record BookingEmail(string Id, int Attempts, string CustomerEmail, string Summary, string? Slot, int Minutes,
    string Kind = "call-booking", Business? Business = null);

public sealed class BookingEmailSender
{
    public const string Recipient = "info@coffeenet.uk";
    private readonly IConfigurationSection settings;
    private readonly bool testRelay;
    private readonly SecureSocketOptions security;
    public bool IsConfigured { get; }

    public BookingEmailSender(IConfiguration configuration, IHostEnvironment environment)
    {
        settings = configuration.GetSection("BookingEmail");
        var host = settings["Host"] ?? "";
        // An unencrypted relay is permitted only for isolated loopback integration tests.
        testRelay = environment.IsEnvironment("Testing") && settings["Security"] == "None"
            && (host == "localhost" || IPAddress.TryParse(host, out var address) && IPAddress.IsLoopback(address));
        security = settings["Security"] == "SslOnConnect" ? SecureSocketOptions.SslOnConnect : SecureSocketOptions.StartTls;
        var validSecurity = settings["Security"] is null or "StartTls" or "SslOnConnect" || testRelay;
        IsConfigured = settings.GetValue<bool>("Enabled") && !string.IsNullOrWhiteSpace(host)
            && settings.GetValue("Port", 587) is >= 1 and <= 65535 && validSecurity
            && MailboxAddress.TryParse(settings["FromAddress"], out _)
            && (string.IsNullOrWhiteSpace(settings["CopyTo"]) || MailboxAddress.TryParse(settings["CopyTo"], out _))
            && (testRelay || !string.IsNullOrWhiteSpace(settings["Username"]) && !string.IsNullOrWhiteSpace(settings["Password"]));
    }

    public async Task SendAsync(BookingEmail booking, CancellationToken cancellationToken)
    {
        if (!IsConfigured) throw new InvalidOperationException("Booking email is not configured.");
        var call = booking.Kind == "call-booking" && booking.Slot is not null;
        var label = call ? "call booking" : booking.Kind == "free-review" ? "website review request"
            : booking.Kind == "general-enquiry" ? "business enquiry" : "website enquiry";
        var subject = $"Coffeenet: new {label}";
        if (call)
        {
            var time = TimeZoneInfo.ConvertTime(DateTimeOffset.Parse(booking.Slot!, CultureInfo.InvariantCulture), TimeZoneInfo.FindSystemTimeZoneById("Europe/London"));
            subject += $" — {time.ToString("d MMM yyyy, HH:mm", CultureInfo.GetCultureInfo("en-GB"))} UK time";
        }
        var business = booking.Business;
        var details = call || business is null ? "" : $"Business: {business.Name}\nIndustry: {business.Industry}\nRequested help: {business.Offer}\nLocation: {business.Location}\nServices: {business.Services}\nContact details: {business.Contact}\n\n";
        var message = new MimeMessage
        {
            // Retried deliveries retain their identity; the outbox records SMTP acceptance.
            MessageId = $"{(call ? "call-booking" : "enquiry")}-{booking.Id}@coffeenet.uk",
            Date = DateTimeOffset.UtcNow,
            Subject = subject,
            Body = new TextPart("plain")
            {
                Text = $"A new {label} has been received by Coffeenet.\n\n{details}{booking.Summary}\nCustomer email: {booking.CustomerEmail}\n{(call ? "Booking" : "Enquiry")} reference: {booking.Id}\n\n{(call ? "All times above are UK time (Europe/London).\n" : "")}View and manage this request in the private inbox: https://coffeenet.uk/inbox\n\nThis is an owner notification. The customer's request is already saved on the website.",
                ContentTransferEncoding = ContentEncoding.Base64
            }
        };
        message.From.Add(new MailboxAddress("Coffeenet alerts", MailboxAddress.Parse(settings["FromAddress"]!).Address));
        message.To.Add(MailboxAddress.Parse(Recipient));
        if (MailboxAddress.TryParse(settings["CopyTo"], out var copy) && !copy.Address.Equals(Recipient, StringComparison.OrdinalIgnoreCase))
            message.Cc.Add(copy);
        if (MailboxAddress.TryParse(booking.CustomerEmail, out var customer)) message.ReplyTo.Add(customer);
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeout.CancelAfter(TimeSpan.FromSeconds(30));
        using var client = new SmtpClient { Timeout = 30_000 };
        await client.ConnectAsync(settings["Host"]!, settings.GetValue("Port", 587), testRelay ? SecureSocketOptions.None : security, timeout.Token);
        if (!testRelay) await client.AuthenticateAsync(settings["Username"]!, settings["Password"]!, timeout.Token);
        await client.SendAsync(message, timeout.Token);
        // Once DATA has been accepted, a failed QUIT must not cause duplicate delivery.
        try { await client.DisconnectAsync(true, timeout.Token); }
        catch { /* SMTP acceptance above is the delivery boundary. */ }
    }
}

public sealed class BookingEmailWorker(QuoteStore store, BookingEmailSender sender, IHostEnvironment environment,
    ILogger<BookingEmailWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!sender.IsConfigured)
        {
            logger.LogWarning("Owner email delivery is not configured. New call and enquiry alerts remain in the persistent outbox; requests and the owner inbox continue to work.");
            return;
        }
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                var booking = store.NextBookingEmail();
                if (booking is null)
                {
                    await Task.Delay(environment.IsEnvironment("Testing") ? 200 : 10_000, stoppingToken);
                    continue;
                }
                try
                {
                    await sender.SendAsync(booking, stoppingToken);
                    store.RecordBookingEmail(booking.Id, true);
                    logger.LogInformation("Owner notification accepted by the email provider for reference {BookingId}.", booking.Id);
                }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
                catch (Exception error)
                {
                    // Never store/log SMTP replies, credentials, email bodies or customer details.
                    var failure = error is SmtpCommandException command ? $"SmtpStatus{(int)command.StatusCode}" : error.GetType().Name;
                    var retry = environment.IsEnvironment("Testing") ? 2 : Math.Min(3600, 60 * (1 << Math.Min(booking.Attempts, 6)));
                    store.RecordBookingEmail(booking.Id, false, failure, retry);
                    logger.LogWarning("Owner notification {BookingId} failed ({Failure}); retry scheduled.", booking.Id, failure);
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            catch (Exception error)
            {
                logger.LogError("Owner notification queue unavailable ({Failure}); retrying shortly.", error.GetType().Name);
                try { await Task.Delay(5000, stoppingToken); }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            }
        }
    }
}
