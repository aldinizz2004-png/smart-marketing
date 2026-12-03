namespace SmartMarketingPlatform.Common.Options;

// "App" section: where the web app lives, for links sent by email.
public sealed class AppOptions
{
    public const string SectionName = "App";

    public string WebBaseUrl { get; init; } = "http://localhost:5173";
    public string ProductName { get; init; } = "Smart Marketing";

    // People of the company running the platform: they confirm payments and get new-subscription emails.
    public string[] PlatformAdminEmails { get; init; } = [];

    public bool IsPlatformAdmin(string? email) =>
        !string.IsNullOrWhiteSpace(email) && PlatformAdminEmails.Any(a => string.Equals(a.Trim(), email.Trim(), StringComparison.OrdinalIgnoreCase));
}
