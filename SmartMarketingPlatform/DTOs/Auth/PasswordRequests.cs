using System.ComponentModel.DataAnnotations;

namespace SmartMarketingPlatform.DTOs.Auth;

// Same rules as at sign-up: 8+ characters, at least one letter and one digit.
[AttributeUsage(AttributeTargets.Property)]
public sealed class NewPasswordAttribute() : RegularExpressionAttribute(@"^(?=.*[A-Za-z])(?=.*\d).{8,100}$")
{
    public override string FormatErrorMessage(string name) =>
        "Password must be 8 to 100 characters with at least one letter and one digit.";
}

public sealed class ChangePasswordRequest
{
    [Required, MaxLength(100)]
    public string? CurrentPassword { get; init; }

    [Required, NewPassword]
    public string? NewPassword { get; init; }
}

public sealed class ForgotPasswordRequest
{
    [Required, EmailAddress, MaxLength(256)]
    public string? Email { get; init; }
}

public sealed class ResetPasswordRequest
{
    [Required, MaxLength(2000)]
    public string? Token { get; init; }

    [Required, NewPassword]
    public string? NewPassword { get; init; }
}
