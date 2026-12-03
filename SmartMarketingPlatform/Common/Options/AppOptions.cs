namespace SmartMarketingPlatform.Common.Options;

// "App" section: where the web app lives, for links sent by email.
public sealed class AppOptions
{
    public const string SectionName = "App";

    public string WebBaseUrl { get; init; } = "http://localhost:5173";
    public string ProductName { get; init; } = "Smart Marketing";
}
