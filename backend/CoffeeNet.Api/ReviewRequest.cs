using System.ComponentModel.DataAnnotations;
using System.Text.RegularExpressions;

namespace CoffeeNet.Api;

public sealed record ReviewRequest(Guid RequestId, string? Email, string? Phone, string? Website, string? BusinessName, string? Address)
{
    public Dictionary<string, string[]> Validate()
    {
        var errors = new Dictionary<string, string[]>();
        if (RequestId == Guid.Empty) errors["requestId"] = ["A request identifier is required."];
        if (string.IsNullOrWhiteSpace(Email) && string.IsNullOrWhiteSpace(Phone)) errors["contact"] = ["Provide an email address or phone number."];
        if (!string.IsNullOrWhiteSpace(Email) && (Email.Length > 254 || Email.Any(char.IsControl) || !new EmailAddressAttribute().IsValid(Email.Trim()))) errors["email"] = ["Enter a valid email address."];
        if (!string.IsNullOrWhiteSpace(Phone) && (Phone.Length > 50 || !Regex.IsMatch(Phone, @"^[+\d\s().-]+$") || Phone.Count(char.IsDigit) < 7)) errors["phone"] = ["Enter a valid phone number."];
        if (!string.IsNullOrWhiteSpace(Website) && (Website.Length > 2048 || !Uri.TryCreate(Website, UriKind.Absolute, out var uri) || uri.Scheme is not ("http" or "https") || !uri.Host.Contains('.') || !string.IsNullOrEmpty(uri.UserInfo))) errors["website"] = ["Enter a valid HTTP or HTTPS website address."];
        if (BusinessName?.Length > 200) errors["businessName"] = ["Use up to 200 characters."];
        if (Address?.Length > 1000) errors["address"] = ["Use up to 1000 characters."];
        return errors;
    }

    public QuoteRequest ToQuote() => new(RequestId, Email?.Trim() ?? "", $"Free website review\nBusiness: {BusinessName?.Trim()}\nWebsite: {Website?.Trim()}\nTown or area: {Address?.Trim()}\nPhone: {Phone?.Trim()}",
        new Business(string.IsNullOrWhiteSpace(BusinessName) ? "Website review request" : BusinessName.Trim(), "Website review", "Free website review", "", "", Phone?.Trim() ?? "", "clean", "forest"), "free-review");
}
