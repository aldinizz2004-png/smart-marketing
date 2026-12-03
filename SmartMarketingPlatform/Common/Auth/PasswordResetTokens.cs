using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.DataProtection;

namespace SmartMarketingPlatform.Common.Auth;

// A signed, time-limited token for the "forgot password" link. Nothing is stored in the database:
// the token carries the user id and a fingerprint of the current password hash, so it stops working
// as soon as the password changes (it can be used once) and after the lifetime ends.
public sealed class PasswordResetTokens(IDataProtectionProvider dataProtection, TimeProvider clock)
{
    public static readonly TimeSpan Lifetime = TimeSpan.FromHours(1);

    private readonly ITimeLimitedDataProtector protector =
        dataProtection.CreateProtector("SmartMarketingPlatform.PasswordReset.v1").ToTimeLimitedDataProtector();

    public string Create(Guid userId, string passwordHash) =>
        protector.Protect($"{userId:N}|{Fingerprint(passwordHash)}", clock.GetUtcNow().Add(Lifetime));

    // The user id when the token is genuine and not expired; the caller still checks the fingerprint.
    public (Guid UserId, string Fingerprint)? Read(string token)
    {
        try
        {
            var payload = protector.Unprotect(token, out var expiresAt);
            if (expiresAt <= clock.GetUtcNow()) return null;
            var parts = payload.Split('|');
            return parts.Length == 2 && Guid.TryParseExact(parts[0], "N", out var id) ? (id, parts[1]) : null;
        }
        catch (CryptographicException)
        {
            return null;
        }
    }

    public static string Fingerprint(string passwordHash) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(passwordHash)))[..32];
}
