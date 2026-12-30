using System.Security.Cryptography;
using System.Text;
using System.Threading.RateLimiting;
using CoffeeNet.Api;
using Microsoft.Extensions.FileProviders;
using PdfSharp.Fonts;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Antiforgery;
using System.Collections.Concurrent;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;
using System.Net;

var builder = WebApplication.CreateBuilder(args);
builder.Logging.ClearProviders();
builder.Logging.AddConsole();
builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = 32_768);
builder.Services.AddProblemDetails();
if (builder.Configuration.GetValue<bool>("ReverseProxy:Enabled"))
{
    builder.Services.Configure<ForwardedHeadersOptions>(options =>
    {
        options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
        options.ForwardLimit = 1;
        options.KnownIPNetworks.Clear();
        options.KnownProxies.Clear();
        options.KnownProxies.Add(IPAddress.Loopback);
        options.KnownProxies.Add(IPAddress.IPv6Loopback);
    });
}
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = 429;
    options.AddPolicy("login", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = builder.Environment.IsEnvironment("Testing") ? builder.Configuration.GetValue("Admin:LoginAttemptLimit", 5) : 5, Window = TimeSpan.FromMinutes(5), QueueLimit = 0 }));
    options.AddPolicy("public", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 20, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
    options.AddPolicy("painting-read", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 120, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
    options.AddPolicy("admin", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 60, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
});

var dataDirectory = Path.GetFullPath(builder.Configuration["DataDirectory"] ?? Path.Combine(builder.Environment.ContentRootPath, "App_Data"));
Directory.CreateDirectory(dataDirectory);
var protection = builder.Services.AddDataProtection().SetApplicationName("Coffeenet.Owner");
if (builder.Environment.IsDevelopment() || builder.Environment.IsEnvironment("Testing")) protection.UseEphemeralDataProtectionProvider();
else
{
    protection.PersistKeysToFileSystem(new DirectoryInfo(Path.Combine(dataDirectory, "session-keys")));
    if (OperatingSystem.IsWindows()) protection.ProtectKeysWithDpapi();
}
var owner = new OwnerAccount(builder.Configuration, builder.Environment.IsDevelopment(), dataDirectory);
var paintingUsers = new PaintingUsers(dataDirectory);
var sessions = new ConcurrentDictionary<string, LoginSession>();
void RevokeSessions(string subject)
{
    foreach (var entry in sessions.Where(item => item.Value.Subject == subject)) sessions.TryRemove(entry.Key, out _);
}
builder.Services.AddSingleton(paintingUsers);
builder.Services.AddSingleton(owner);
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(options =>
{
    options.Cookie.Name = "Coffeenet.Owner";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.Cookie.SecurePolicy = builder.Environment.IsDevelopment() || builder.Environment.IsEnvironment("Testing") ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
    options.ExpireTimeSpan = TimeSpan.FromMinutes(30);
    options.SlidingExpiration = false;
    options.Events.OnRedirectToLogin = context => { context.Response.StatusCode = 401; return Task.CompletedTask; };
    options.Events.OnRedirectToAccessDenied = context => { context.Response.StatusCode = 403; return Task.CompletedTask; };
    options.Events.OnValidatePrincipal = async context =>
    {
        var principal = context.Principal;
        var id = principal?.FindFirstValue("session");
        var scope = principal?.FindFirstValue("scope");
        var subject = principal?.FindFirstValue(ClaimTypes.NameIdentifier);
        var expectedSubject = scope == "owner" ? "owner" : "painting:" + subject;
        var credentialValid = false;
        if (scope == "owner") credentialValid = principal?.Identity?.Name == owner.Credentials.Username && principal.FindFirstValue("credential") == owner.Credentials.PasswordHash;
        else if (scope == "painting" && subject is not null)
        {
            var member = paintingUsers.Get(subject);
            credentialValid = member is { Enabled: true } && member.Username == principal?.Identity?.Name && member.PasswordHash == principal?.FindFirstValue("credential");
        }
        if (!credentialValid || id is null || !sessions.TryGetValue(id, out var active) || active.ExpiresAt <= DateTimeOffset.UtcNow || active.Subject != expectedSubject)
        { context.RejectPrincipal(); await context.HttpContext.SignOutAsync(); }
    };
});
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("CoffeeNetOwner", policy => policy.RequireAuthenticatedUser().RequireClaim("scope", "owner"));
    options.AddPolicy("PaintingAccess", policy => policy.RequireAuthenticatedUser().RequireAssertion(context =>
        context.User.FindFirstValue("scope") == "owner" || context.User.FindFirstValue("scope") == "painting" && context.User.FindFirstValue("must_change_password") != "true"));
});
builder.Services.AddAntiforgery(options => { options.HeaderName = "X-CSRF-TOKEN"; options.Cookie.SameSite = SameSiteMode.Strict; options.Cookie.SecurePolicy = builder.Environment.IsDevelopment() || builder.Environment.IsEnvironment("Testing") ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always; });
builder.Services.AddSingleton(new QuoteStore(dataDirectory));
builder.Services.AddSingleton(new PaintingStore(dataDirectory));
builder.Services.AddSingleton<BookingEmailSender>();
builder.Services.AddHostedService<BookingEmailWorker>();
builder.Services.AddSingleton<PaintingEmailSettings>();
builder.Services.AddSingleton<PaintingEmailSender>();
builder.Services.AddHostedService<PaintingEmailWorker>();

GlobalFontSettings.FontResolver = new BundledFontResolver();

var app = builder.Build();
if (builder.Configuration.GetValue<bool>("ReverseProxy:Enabled")) app.UseForwardedHeaders();
app.UseExceptionHandler();
app.Use(async (context, next) =>
{
    context.Response.Headers.XContentTypeOptions = "nosniff";
    context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    if (context.Request.Path.StartsWithSegments("/api")) context.Response.Headers.CacheControl = "no-store";
    await next();
});
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.Use(async (context, next) =>
{
    if ((context.Request.Path.StartsWithSegments("/api/auth") || context.Request.Path.StartsWithSegments("/api/admin") || context.Request.Path.StartsWithSegments("/api/painting/admin")) && context.Request.Method is not ("GET" or "HEAD"))
    {
        try { await context.RequestServices.GetRequiredService<IAntiforgery>().ValidateRequestAsync(context); }
        catch (AntiforgeryValidationException) { context.Response.StatusCode = 400; return; }
    }
    await next();
});
app.MapGet("/api/auth/session", (HttpContext context, IAntiforgery antiforgery) =>
{
    var authenticated = context.User.Identity?.IsAuthenticated == true;
    var scope = authenticated ? context.User.FindFirstValue("scope") : null;
    return Results.Ok(new { authenticated, csrfToken = antiforgery.GetAndStoreTokens(context).RequestToken,
        username = authenticated ? context.User.Identity!.Name : null,
        displayName = authenticated ? context.User.FindFirstValue("display_name") : null,
        accessScope = scope, canManageUsers = scope == "owner",
        mustChangePassword = authenticated && context.User.FindFirstValue("must_change_password") == "true" });
});
app.MapPost("/api/auth/login", async (OwnerLogin login, HttpContext context) =>
{
    if (!builder.Environment.IsDevelopment() && !builder.Environment.IsEnvironment("Testing") && !context.Request.IsHttps)
        return Results.BadRequest(new { detail = "Use HTTPS to sign in." });
    var account = owner.Credentials;
    string username, displayName, credential, scope, userId, subject;
    var mustChange = false;
    if (string.Equals(login.Username?.Trim(), account.Username, StringComparison.OrdinalIgnoreCase))
    {
        if (!owner.Verify(login) || !ReferenceEquals(account, owner.Credentials)) return Results.Json(new { detail = "The username or password wasn’t accepted." }, statusCode: 401);
        username = account.Username; displayName = account.Username; credential = account.PasswordHash; scope = "owner"; userId = "owner"; subject = "owner";
    }
    else
    {
        var member = paintingUsers.Verify(login);
        if (member is null) return Results.Json(new { detail = "The username or password wasn’t accepted." }, statusCode: 401);
        username = member.Username; displayName = member.DisplayName; credential = member.PasswordHash; scope = "painting"; userId = member.Id; subject = "painting:" + member.Id; mustChange = member.MustChangePassword;
    }
    foreach (var expired in sessions.Where(x => x.Value.ExpiresAt <= DateTimeOffset.UtcNow)) sessions.TryRemove(expired.Key, out _);
    var id = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
    sessions[id] = new(DateTimeOffset.UtcNow.AddMinutes(30), subject);
    await context.SignInAsync(new ClaimsPrincipal(new ClaimsIdentity(new[] {
        new Claim(ClaimTypes.Name, username), new Claim(ClaimTypes.NameIdentifier, userId), new Claim("display_name", displayName),
        new Claim("scope", scope), new Claim("must_change_password", mustChange ? "true" : "false"), new Claim("credential", credential), new Claim("session", id)
    }, CookieAuthenticationDefaults.AuthenticationScheme)), new AuthenticationProperties { IsPersistent = false });
    return Results.Ok(new { ok = true });
}).RequireRateLimiting("login");
app.MapPost("/api/auth/logout", async (HttpContext context) => { var id = context.User.FindFirstValue("session"); if (id is not null) sessions.TryRemove(id, out _); await context.SignOutAsync(); return Results.Ok(new { ok = true }); }).RequireAuthorization();
app.MapPost("/api/auth/password", async (OwnerPasswordChange change, HttpContext context) =>
{
    if (!builder.Environment.IsDevelopment() && !builder.Environment.IsEnvironment("Testing") && !context.Request.IsHttps)
        return Results.BadRequest(new { detail = "Use HTTPS to change your password." });
    if (change.NewPassword is null || change.NewPassword.Length < 8 || change.NewPassword.Length > 512)
        return Results.BadRequest(new { detail = "Choose a password between 8 and 512 characters." });
    if (change.NewPassword != change.ConfirmPassword)
        return Results.BadRequest(new { detail = "The new passwords do not match." });
    if (change.NewPassword == change.CurrentPassword)
        return Results.BadRequest(new { detail = "Choose a different password from your current one." });
    var isOwner = context.User.FindFirstValue("scope") == "owner";
    var userId = context.User.FindFirstValue(ClaimTypes.NameIdentifier);
    var changed = isOwner ? owner.ChangePassword(change) : userId is not null && paintingUsers.ChangePassword(userId, change);
    if (!changed) return Results.BadRequest(new { detail = "Your current password wasn’t accepted." });
    RevokeSessions(isOwner ? "owner" : "painting:" + userId);
    await context.SignOutAsync();
    return Results.Ok(new { ok = true });
}).RequireAuthorization().RequireRateLimiting("login");
app.MapGet("/api/health", () => Results.Ok(new { ok = true }));
app.MapPaintingUsers(RevokeSessions);
app.MapPaintingBusiness();
app.MapPaintingEmail();
app.MapGet("/api/admin/booking-notifications", (QuoteStore store, BookingEmailSender sender) => Results.Ok(store.BookingEmailStatus(sender.IsConfigured))).RequireAuthorization("CoffeeNetOwner").RequireRateLimiting("admin");
app.MapGet("/api/call-slots", (QuoteStore store) => Results.Ok(new { timezone = "Europe/London", slots = store.CallSlots().Where(slot => !slot.Booked) })).RequireRateLimiting("public");
app.MapPost("/api/call-bookings", (CallBooking request, QuoteStore store) =>
{
    var errors = request.Validate();
    if (errors.Count > 0) return Results.ValidationProblem(errors);
    var slot = DateTimeOffset.Parse(request.Slot!, System.Globalization.CultureInfo.InvariantCulture).ToUniversalTime().ToString("O");
    var available = store.CallSlots().FirstOrDefault(item => item.Slot == slot);
    if (available is null) return Results.BadRequest(new { detail = "This time is no longer available. Choose another slot." });
    if (!store.BookCall(slot, available.Minutes, request.ToQuote(slot, available.Minutes))) return Results.Conflict(new { detail = "That time has just been booked or this booking reference was already used. Choose another slot." });
    return Results.Ok(new { ok = true, id = request.RequestId, slot, minutes = available.Minutes });
}).RequireRateLimiting("public");

app.MapPost("/api/brochures", (Business business) =>
{
    var errors = business.Validate();
    if (errors.Count > 0) return Results.ValidationProblem(errors);
    return Results.File(BrochureRenderer.Render(business.Normalized()), "application/pdf", "business-brochure.pdf");
}).RequireRateLimiting("public");

app.MapPost("/api/quotes", (QuoteRequest request, QuoteStore store) =>
{
    if (request.DesignId == "painting-v1") return Results.BadRequest(new { detail = "Painting enquiries belong to MT decoration. Use /painting/quote.", quoteUrl = "/painting/quote" });
    var errors = request.Validate();
    if (errors.Count > 0) return Results.ValidationProblem(errors);
    if (request.Requirements is not null) request = request with { Message = string.Join("\n", new[] { request.Message?.Trim(), request.Requirements.Summary() }.Where(x => !string.IsNullOrEmpty(x))) };
    if (!store.Save(request)) return Results.Conflict(new { detail = "This request ID was already used for different details." });
    return Results.Ok(new { ok = true, id = request.RequestId });
}).RequireRateLimiting("public");

app.MapPost("/api/estimates", (WebsiteRequirements requirements) => requirements.Valid
    ? Results.Ok(requirements.Estimate())
    : Results.BadRequest(new { detail = "Choose valid website requirements." })).RequireRateLimiting("public");

app.MapPost("/api/reviews", (ReviewRequest request, QuoteStore store) =>
{
    var errors = request.Validate();
    if (errors.Count > 0) return Results.ValidationProblem(errors);
    if (!store.Save(request.ToQuote())) return Results.Conflict(new { detail = "This request ID was already used for different details." });
    return Results.Ok(new { ok = true, id = request.RequestId });
}).RequireRateLimiting("public");

var admin = app.MapGroup("/api/admin").RequireRateLimiting("admin").RequireAuthorization("CoffeeNetOwner");
admin.MapGet("/call-slots", (QuoteStore store) => Results.Ok(store.CallSlots()));
admin.MapPost("/call-slots/bulk", (AddCallSlots request, QuoteStore store) =>
{
    var slots = request.ValidSlots();
    if (slots is null) return Results.BadRequest(new { detail = "Choose up to 200 slots using future UK dates within six months, valid times and a supported call length. No times were added." });
    if (!store.AddCallSlots(slots, out var added, out var skipped)) return Results.Conflict(new { detail = "Some times overlap each other or an existing call. Adjust the dates or times and try again. No new times were added." });
    return Results.Ok(new { ok = true, added, skipped });
});
admin.MapPost("/call-slots", (AddCallSlot request, QuoteStore store) =>
{
    var slot = request.UtcSlot();
    if (slot is null) return Results.BadRequest(new { detail = "Choose a future UK date and time within six months, and a supported call length. Clock-change times that are missing or ambiguous cannot be used." });
    if (!store.AddCallSlot(slot, request.Minutes)) return Results.Conflict(new { detail = "This time overlaps another available or booked call." });
    return Results.Ok(new { ok = true });
});
admin.MapDelete("/call-slots", ([Microsoft.AspNetCore.Mvc.FromBody] RemoveCallSlot request, QuoteStore store) =>
{
    if (!DateTimeOffset.TryParse(request.Slot, out var date)) return Results.BadRequest(new { detail = "Choose a valid slot." });
    return store.RemoveCallSlot(date.ToUniversalTime().ToString("O")) ? Results.Ok(new { ok = true }) : Results.Conflict(new { detail = "This slot is booked or was already removed. Booked calls cannot be removed here." });
});
admin.MapGet("/quotes", (int? offset, QuoteStore store) => Results.Ok(store.List(Math.Clamp(offset ?? 0, 0, 1_000_000))));
admin.MapPatch("/quotes/{id:guid}", (Guid id, QuoteStatus update, QuoteStore store) =>
{
    if (update.Status is not ("new" or "contacted" or "closed")) return Results.BadRequest(new { detail = "Choose new, contacted or closed." });
    return store.UpdateStatus(id, update.Status) ? Results.Ok(new { ok = true }) : Results.NotFound();
});

var frontendDirectory = Path.GetFullPath(builder.Configuration["FrontendDirectory"] ?? Path.Combine(builder.Environment.ContentRootPath, "../../frontend/dist"));
if (Directory.Exists(frontendDirectory))
{
    var provider = new PhysicalFileProvider(frontendDirectory);
    app.UseDefaultFiles(new DefaultFilesOptions { FileProvider = provider });
    app.UseStaticFiles(new StaticFileOptions { FileProvider = provider });
    app.MapFallback((HttpContext context) =>
    {
        if (context.Request.Path.StartsWithSegments("/api")) return Results.NotFound();
        var path = context.Request.Path.Value?.TrimEnd('/') ?? "";
        if ((path == "/enquiry" || path == "/contact") && context.Request.Query["design"].ToString() is "painting" or "painting-v1")
            return Results.Redirect("/painting/quote");
        if (context.Request.Path.StartsWithSegments("/painting"))
        {
            context.Response.Headers["X-Robots-Tag"] = "noindex, nofollow";
            context.Response.Headers.CacheControl = "no-store";
            return Results.File(Path.Combine(frontendDirectory, "painting", "index.html"), "text/html");
        }
        if (path == "") return Results.File(Path.Combine(frontendDirectory, "index.html"), "text/html");
        var redirects = new Dictionary<string, string> { ["/websites"] = "/website-studio", ["/quote-inbox"] = "/inbox", ["/contact"] = "/enquiry" };
        if (redirects.TryGetValue(path, out var target)) return Results.Redirect(target + context.Request.QueryString, permanent: true);
        // The allowlist prevents arbitrary paths from resolving to files on disk.
        var publicPages = new HashSet<string> { "/pricing", "/automation", "/business-assessment", "/process-improvement", "/work", "/about", "/website-studio", "/free-review", "/enquiry", "/contact", "/book-a-call", "/privacy", "/terms", "/cookies" };
        if (publicPages.Contains(path))
        {
            var pageFile = Path.Combine(frontendDirectory, "pages", path.TrimStart('/') + ".html");
            if (File.Exists(pageFile)) return Results.File(pageFile, "text/html");
        }
        if (path == "/inbox" || path == "/website-studio/custom" || context.Request.Path.StartsWithSegments("/preview"))
        {
            context.Response.Headers["X-Robots-Tag"] = "noindex, follow";
            var shell = Path.Combine(frontendDirectory, path == "/inbox" ? "pages/inbox.html" : path == "/website-studio/custom" ? "pages/website-studio-custom.html" : "shell.html");
            return Results.File(File.Exists(shell) ? shell : Path.Combine(frontendDirectory, "index.html"), "text/html");
        }
        // Older frontend builds continue working until the SEO build is uploaded.
        var notFound = Path.Combine(frontendDirectory, "404.html");
        if (!File.Exists(notFound)) return Results.File(Path.Combine(frontendDirectory, "index.html"), "text/html");
        context.Response.StatusCode = StatusCodes.Status404NotFound;
        context.Response.Headers["X-Robots-Tag"] = "noindex, follow";
        return Results.File(notFound, "text/html");
    });
}
app.Run();

