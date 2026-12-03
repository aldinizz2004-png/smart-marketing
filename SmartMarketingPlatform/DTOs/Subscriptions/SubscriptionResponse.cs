using SmartMarketingPlatform.DTOs.Common;
using SmartMarketingPlatform.Enums;

namespace SmartMarketingPlatform.DTOs.Subscriptions;

public sealed record SubscriptionResponse(
    Guid Id,
    SubscriptionPlan Plan,
    int MaxPostsPerDay,
    SubscriptionDuration Duration,
    decimal Price,
    string Currency,
    DateTimeOffset StartsAt,
    DateTimeOffset EndsAt,
    StatusInfo Status,
    Guid? RenewedFromSubscriptionId,
    DateTimeOffset? CanceledAt,
    bool GrantsAccessNow,
    DateTimeOffset CreatedAt,
    bool IsTrial = false);

// The platform admin's view of a subscription request: who asked and what they owe.
public sealed record AdminSubscriptionResponse(
    Guid Id,
    Guid TenantId,
    string TenantName,
    string? OwnerName,
    string? OwnerEmail,
    SubscriptionPlan Plan,
    SubscriptionDuration Duration,
    decimal Price,
    string Currency,
    StatusInfo Status,
    bool IsTrial,
    string? PaymentReference,
    DateTimeOffset StartsAt,
    DateTimeOffset EndsAt,
    DateTimeOffset CreatedAt);

// GET /api/plans: what each plan allows and costs (for the pricing page).
public sealed record PlanResponse(
    SubscriptionPlan Plan,
    int MaxPostsPerDay,
    string Currency,
    IReadOnlyDictionary<SubscriptionDuration, decimal> Prices);
