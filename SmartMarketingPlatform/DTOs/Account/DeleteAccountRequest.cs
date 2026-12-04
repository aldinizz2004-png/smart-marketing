using System.ComponentModel.DataAnnotations;

namespace SmartMarketingPlatform.DTOs.Account;

public sealed class DeleteAccountRequest
{
    [Required, MaxLength(100)]
    public string? Password { get; init; }
}
