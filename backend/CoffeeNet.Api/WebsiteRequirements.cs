namespace CoffeeNet.Api;

public sealed record WebsiteRequirements(string? Existing, string? Pages, string[]? Features, string? Support)
{
    public bool Valid => Existing is "new" or "refresh" or "unsure" && Pages is "small" or "medium" or "large" or "unsure" && Support is "yes" or "no" or "unsure" && Features is not null && Features.Length <= 3 && Features.Distinct().Count() == Features.Length && Features.All(x => x is "booking" or "payments" or "automation");
    public object Estimate()
    {
        var custom = Pages == "large" || Features!.Any(x => x is "payments" or "automation");
        var grow = Pages == "medium" || Features!.Contains("booking");
        var extra = (Pages == "large" ? 500 : 0) + (Features!.Contains("payments") ? 400 : 0) + (Features.Contains("automation") ? 400 : 0);
        return new { name = custom ? "Pro" : grow ? "Grow" : "Start", low = (custom ? 1199 : grow ? 699 : 349) + extra, high = (custom ? 1999 : grow ? 1199 : 599) + extra };
    }
    public string Summary()
    {
        var estimate = System.Text.Json.JsonSerializer.SerializeToElement(Estimate());
        return $"Website requirements:\nExisting website: {Existing}\nPages: {Pages}\nFeatures: {(Features!.Length == 0 ? "Contact form / help me decide" : string.Join(", ", Features))}\nOngoing support: {Support}\nEstimated build: £{estimate.GetProperty("low").GetInt32():N0}–£{estimate.GetProperty("high").GetInt32():N0} ({estimate.GetProperty("name").GetString()}); indicative, final quote after scoping. Hosting, domains, paid services and maintenance separate.";
    }
}
