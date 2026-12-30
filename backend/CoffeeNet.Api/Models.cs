using System.ComponentModel.DataAnnotations;
using System.Text.Json;

namespace CoffeeNet.Api;

public sealed record Business(string? Name, string? Industry, string? Offer, string? Location,
    string? Services, string? Contact, string? Style, string? Colour)
{
    public Business Normalized() => new(Name?.Trim(), Industry?.Trim(), Offer?.Trim(), Location?.Trim() ?? "",
        Services?.Trim() ?? "", Contact?.Trim() ?? "", Style, Colour);

    public Dictionary<string, string[]> Validate()
    {
        var errors = new Dictionary<string, string[]>();
        Check("name", Name, 80, true);
        Check("industry", Industry, 60, true);
        Check("offer", Offer, 450, true);
        Check("location", Location, 80);
        Check("services", Services, 360);
        Check("contact", Contact, 200);
        if (Style is not ("clean" or "bold" or "elegant")) errors["style"] = ["Choose a valid style."];
        if (Colour is not ("forest" or "ocean" or "clay")) errors["colour"] = ["Choose a valid colour palette."];
        if (ServiceLines.Length > 6 || ServiceLines.Any(line => line.Length > 80))
            errors["services"] = ["Add up to 6 services, with no more than 80 characters each."];
        return errors;

        void Check(string key, string? value, int max, bool required = false)
        {
            if ((required && string.IsNullOrWhiteSpace(value)) || value?.Length > max)
                errors[key] = [$"{key} must {(required ? "be provided and " : "")}be no longer than {max} characters."];
            else if (value?.Any(c => char.IsControl(c) && c is not ('\n' or '\r' or '\t')) == true)
                errors[key] = ["Remove unsupported control characters."];
        }
    }

    [System.Text.Json.Serialization.JsonIgnore]
    public string[] ServiceLines => (Services ?? "").Split('\n', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
}

public sealed record QuoteRequest(Guid RequestId, string? Email, string? Message, Business? Business, string? DesignId = null, WebsiteRequirements? Requirements = null)
{
    public Dictionary<string, string[]> Validate()
    {
        var errors = Business?.Validate() ?? new() { ["business"] = ["Business details are required."] };
        if (RequestId == Guid.Empty) errors["requestId"] = ["A request identifier is required."];
        if (string.IsNullOrWhiteSpace(Email) || Email.Length > 254 || Email.Any(char.IsControl) || !new EmailAddressAttribute().IsValid(Email.Trim()))
            errors["email"] = ["Enter a valid email address."];
        if (Message?.Length > 2000) errors["message"] = ["Your message must be no longer than 2000 characters."];
        if (Requirements is not null && (!Requirements.Valid || Message?.Length > 1200)) errors["requirements"] = ["Choose valid website requirements and use a message of up to 1200 characters."];
        if (DesignId is not (null or "business-one-page-v1" or "construction-v1" or "restaurant-v1" or "barber-v1" or "garage-v1" or "salon-v1" or "coffee-v1" or "painting-v1" or "general-enquiry")) errors["designId"] = ["Choose a recognised website design."];
        return errors;
    }
}

public sealed record SavedQuote(string Id, string CreatedAt, string Status, string Email, string Message, Business Business,
    string Template = "business-one-page-v1");
public sealed record QuoteStatus(string Status);

public static class AppJson
{
    public static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web);
}
