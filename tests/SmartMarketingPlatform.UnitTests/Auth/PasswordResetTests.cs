using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.DataProtection;
using SmartMarketingPlatform.Common.Auth;
using SmartMarketingPlatform.Common.Notifications;
using SmartMarketingPlatform.DTOs.Auth;

namespace SmartMarketingPlatform.UnitTests.Auth;

public class PasswordResetTests
{
    private sealed class MovableClock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = DateTimeOffset.UtcNow;
        public override DateTimeOffset GetUtcNow() => Now;
    }

    private static readonly Guid UserId = Guid.NewGuid();
    private const string Hash = "AQAAAAIAAYagAAAAEhash-of-the-current-password";

    private static (PasswordResetTokens Tokens, MovableClock Clock) Create()
    {
        var clock = new MovableClock();
        return (new PasswordResetTokens(new EphemeralDataProtectionProvider(), clock), clock);
    }

    [Fact]
    public void A_fresh_token_names_the_user_and_the_current_password()
    {
        var (tokens, _) = Create();

        var read = tokens.Read(tokens.Create(UserId, Hash));

        Assert.NotNull(read);
        Assert.Equal(UserId, read.Value.UserId);
        Assert.Equal(PasswordResetTokens.Fingerprint(Hash), read.Value.Fingerprint);
    }

    [Fact]
    public void The_token_stops_matching_once_the_password_changes()
    {
        var (tokens, _) = Create();

        var read = tokens.Read(tokens.Create(UserId, Hash))!.Value;

        Assert.NotEqual(PasswordResetTokens.Fingerprint("AQAAAAIAAYagAAAAEhash-of-a-new-password"), read.Fingerprint);
    }

    [Fact]
    public void An_expired_token_is_refused()
    {
        var (tokens, clock) = Create();
        var token = tokens.Create(UserId, Hash);

        clock.Now = clock.Now.AddHours(2);

        Assert.Null(tokens.Read(token));
    }

    [Theory]
    [InlineData("")]
    [InlineData("not-a-token")]
    [InlineData("CfDJ8AAAAAAAAAAAAAAAAAAAAAA")]
    public void A_made_up_or_damaged_token_is_refused(string token)
    {
        var (tokens, _) = Create();

        Assert.Null(tokens.Read(token));
    }

    [Fact]
    public void A_token_from_another_server_key_is_refused()
    {
        var (tokens, _) = Create();
        var (other, _) = Create();

        Assert.Null(tokens.Read(other.Create(UserId, Hash)));
    }

    [Theory]
    [InlineData("short1", false)]
    [InlineData("onlyletters", false)]
    [InlineData("12345678", false)]
    [InlineData("goodpass1", true)]
    public void New_passwords_follow_the_sign_up_rules(string password, bool valid)
    {
        var request = new ResetPasswordRequest { Token = "t", NewPassword = password };

        var ok = Validator.TryValidateObject(request, new ValidationContext(request), [], validateAllProperties: true);

        Assert.Equal(valid, ok);
    }

    [Fact]
    public void The_email_is_in_the_user_language_and_escapes_the_name()
    {
        var link = "https://app.example/reset-password?token=a%2Bb";

        var ar = PasswordResetEmail.Build("sara@test.local", "<b>Sara</b>", "ar", link, "Smart Marketing");
        var en = PasswordResetEmail.Build("sara@test.local", "Sara", "en", link, "Smart Marketing");

        Assert.Contains("dir=\"rtl\"", ar.HtmlBody);
        Assert.Contains("&lt;b&gt;Sara&lt;/b&gt;", ar.HtmlBody);
        Assert.Contains("href=\"https://app.example/reset-password?token=a%2Bb\"", ar.HtmlBody);
        Assert.Contains("Choose a new password", en.HtmlBody);
        Assert.Equal(["sara@test.local"], en.To);
    }
}
