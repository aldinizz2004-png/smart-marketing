using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using SmartMarketingPlatform.Common.Auth;
using SmartMarketingPlatform.Common.Errors;
using SmartMarketingPlatform.Common.Notifications;
using SmartMarketingPlatform.Common.Options;
using SmartMarketingPlatform.Data;
using SmartMarketingPlatform.DTOs.Auth;
using SmartMarketingPlatform.Entities;

namespace SmartMarketingPlatform.Services;

public interface IPasswordService
{
    // Checks the current password, saves the new one and signs out every session (sign in again after).
    Task ChangeAsync(Guid userId, ChangePasswordRequest request, CancellationToken cancellationToken);

    // Emails a reset link when the account exists. Says nothing either way, so emails cannot be probed.
    Task SendResetLinkAsync(ForgotPasswordRequest request, CancellationToken cancellationToken);

    // Sets the new password from a reset link and signs out every session.
    Task ResetAsync(ResetPasswordRequest request, CancellationToken cancellationToken);
}

public sealed class PasswordService(
    MarketingDbContext db,
    IPasswordHasher<AppUser> passwordHasher,
    PasswordResetTokens resetTokens,
    IEmailSender email,
    IOptions<AppOptions> appOptions,
    TimeProvider clock,
    ILogger<PasswordService> logger) : IPasswordService
{
    public const string InvalidResetLink = "This reset link is invalid or has expired. Ask for a new one.";

    public async Task ChangeAsync(Guid userId, ChangePasswordRequest request, CancellationToken cancellationToken)
    {
        var user = await db.AppUsers.FirstOrDefaultAsync(u => u.Id == userId, cancellationToken)
                   ?? throw new UnauthorizedException("Sign in again.");
        if (user.PasswordHash is null
            || passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.CurrentPassword!) == PasswordVerificationResult.Failed)
            throw new BadRequestException("The current password is wrong.");

        await SetPasswordAsync(user, request.NewPassword!, "password_changed", cancellationToken);
    }

    public async Task SendResetLinkAsync(ForgotPasswordRequest request, CancellationToken cancellationToken)
    {
        var address = AuthService.NormalizeEmail(request.Email!);
        var user = await db.AppUsers.AsNoTracking().FirstOrDefaultAsync(u => u.Email == address, cancellationToken);
        if (user?.PasswordHash is null)
        {
            logger.LogInformation("Password reset asked for an unknown email.");
            return;
        }

        var options = appOptions.Value;
        var token = resetTokens.Create(user.Id, user.PasswordHash);
        var link = $"{options.WebBaseUrl.TrimEnd('/')}/reset-password?token={Uri.EscapeDataString(token)}";
        try
        {
            await email.SendAsync(PasswordResetEmail.Build(user.Email, user.FullName, user.PreferredLanguage, link, options.ProductName), cancellationToken);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            // The answer stays the same: a failed send must not reveal that the account exists.
            logger.LogError(ex, "Could not send the password reset email to user {UserId}.", user.Id);
        }
    }

    public async Task ResetAsync(ResetPasswordRequest request, CancellationToken cancellationToken)
    {
        var read = resetTokens.Read(request.Token!) ?? throw new BadRequestException(InvalidResetLink);
        var user = await db.AppUsers.FirstOrDefaultAsync(u => u.Id == read.UserId, cancellationToken);
        if (user?.PasswordHash is null || PasswordResetTokens.Fingerprint(user.PasswordHash) != read.Fingerprint)
            throw new BadRequestException(InvalidResetLink);

        await SetPasswordAsync(user, request.NewPassword!, "password_reset", cancellationToken);
    }

    private async Task SetPasswordAsync(AppUser user, string newPassword, string reason, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        user.PasswordHash = passwordHasher.HashPassword(user, newPassword);
        await db.SaveChangesAsync(cancellationToken);
        await db.RefreshTokens
            .Where(t => t.UserId == user.Id && t.RevokedAt == null)
            .ExecuteUpdateAsync(s => s
                .SetProperty(t => t.RevokedAt, now)
                .SetProperty(t => t.RevokeReason, reason), cancellationToken);
        logger.LogInformation("Password of user {UserId} set ({Reason}); all sessions ended.", user.Id, reason);
    }
}
