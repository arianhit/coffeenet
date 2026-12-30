using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.Text.RegularExpressions;

namespace CoffeeNet.Api;

public sealed record CallBooking(Guid RequestId, string? Name, string? Email, string? Phone, string? Slot, string? Notes)
{
    public Dictionary<string, string[]> Validate()
    {
        var errors = new Dictionary<string, string[]>();
        if (RequestId == Guid.Empty) errors["requestId"] = ["A booking reference is required."];
        if (string.IsNullOrWhiteSpace(Name) || Name.Length > 80 || Name.Any(char.IsControl)) errors["name"] = ["Enter your name (up to 80 characters)."];
        if (string.IsNullOrWhiteSpace(Email) || Email.Length > 254 || Email.Any(char.IsControl) || !new EmailAddressAttribute().IsValid(Email.Trim())) errors["email"] = ["Enter a valid email address."];
        if (string.IsNullOrWhiteSpace(Phone) || Phone.Length > 40 || !Regex.IsMatch(Phone, @"^[+\d\s().-]+$") || Phone.Count(char.IsDigit) < 7) errors["phone"] = ["Enter a valid telephone number for the call."];
        if (!DateTimeOffset.TryParse(Slot, CultureInfo.InvariantCulture, DateTimeStyles.None, out _)) errors["slot"] = ["Choose an available time."];
        if (Notes?.Length > 1000 || Notes?.Any(c => char.IsControl(c) && c is not ('\r' or '\n' or '\t')) == true) errors["notes"] = ["Use up to 1,000 characters without unsupported characters."];
        return errors;
    }

    public QuoteRequest ToQuote(string slot, int minutes)
    {
        var date = TimeZoneInfo.ConvertTime(DateTimeOffset.Parse(slot, CultureInfo.InvariantCulture), TimeZoneInfo.FindSystemTimeZoneById("Europe/London"));
        return new(RequestId, Email!.Trim(), $"CONFIRMED CALL BOOKING\nWhen: {date:dddd d MMMM yyyy, HH:mm} (UK time)\nDuration: {minutes} minutes\nContact: {Name!.Trim()}\nTelephone: {Phone!.Trim()}\nUTC start: {slot}\nNotes: {Notes?.Trim()}",
            new Business(Name.Trim(), "Call booking", "Free introductory call", "", "", $"Contact name: {Name.Trim()}\nTelephone: {Phone.Trim()}", "clean", "forest"), "call-booking");
    }
}

public sealed record AvailableCall(string Slot, int Minutes, bool Booked);
public sealed record RemoveCallSlot(string? Slot);
public sealed record AddCallSlots(string[]? Dates, string[]? Times, int Minutes)
{
    public List<AvailableCall>? ValidSlots()
    {
        if (Dates is null || Times is null || Dates.Length == 0 || Times.Length == 0 || Dates.Length > 200 || Times.Length > 96 || Dates.Length * Times.Length > 200 || Dates.Distinct().Count() != Dates.Length || Times.Distinct().Count() != Times.Length) return null;
        var slots = new List<AvailableCall>();
        foreach (var date in Dates)
        foreach (var time in Times)
        {
            var slot = new AddCallSlot(date, time, Minutes).UtcSlot();
            if (slot is null) return null;
            slots.Add(new(slot, Minutes, false));
        }
        return slots;
    }
}
public sealed record AddCallSlot(string? Date, string? Time, int Minutes)
{
    public string? UtcSlot()
    {
        if (Minutes is not (15 or 20 or 30 or 45 or 60 or 90 or 120) || !DateTime.TryParseExact($"{Date} {Time}", "yyyy-MM-dd HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out var local)) return null;
        var zone = TimeZoneInfo.FindSystemTimeZoneById("Europe/London");
        if (zone.IsInvalidTime(local) || zone.IsAmbiguousTime(local)) return null;
        var utc = new DateTimeOffset(TimeZoneInfo.ConvertTimeToUtc(DateTime.SpecifyKind(local, DateTimeKind.Unspecified), zone));
        return utc > DateTimeOffset.UtcNow && utc < DateTimeOffset.UtcNow.AddDays(180) ? utc.ToString("O") : null;
    }
}
