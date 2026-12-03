using SmartMarketingPlatform.Data.Seed;
using SmartMarketingPlatform.Enums;

namespace SmartMarketingPlatform.Entities;

// One row per subscription period. A renewal creates a NEW row that points to the
// previous one, so history (renewals, cancellations, expirations) is never overwritten.
public class Subscription
{
    public Guid Id { get; set; }
    public Guid TenantId { get; set; }                    // the tenant is the paying customer
    public SubscriptionPlan Plan { get; set; }            // what the period allows (posts per day ...)
    public SubscriptionDuration Duration { get; set; }
    public decimal Price { get; set; }                    // price paid for this period
    public string Currency { get; set; } = "USD";
    public DateTimeOffset StartsAt { get; set; }
    public DateTimeOffset EndsAt { get; set; }            // StartsAt + Duration
    public int StatusId { get; set; }                     // Statuses (Category = "Subscription")
    public Guid? RenewedFromSubscriptionId { get; set; }  // the period this one renews
    public DateTimeOffset? CanceledAt { get; set; }
    public string? PaymentReference { get; set; }
    public bool IsTrial { get; set; }                     // the free first period; one per tenant, never paid
    public byte? LastReminderDays { get; set; }           // the last "ends in N days" email sent (7, then 1)
    public DateTimeOffset CreatedAt { get; set; }

    public Tenant Tenant { get; set; } = null!;
    public Status Status { get; set; } = null!;
    public Subscription? RenewedFrom { get; set; }
    public Subscription? RenewedBy { get; set; }

    public static DateTimeOffset CalculateEndsAt(DateTimeOffset startsAt, SubscriptionDuration duration)
        => startsAt.AddMonths((int)duration);

    // Active from the moment it is created, free, for a fixed number of days.
    public static Subscription NewTrial(Guid tenantId, SubscriptionPlan plan, int days, string currency, DateTimeOffset now) => new()
    {
        TenantId = tenantId,
        Plan = plan,
        Duration = SubscriptionDuration.OneMonth,
        Price = 0,
        Currency = currency,
        StartsAt = now,
        EndsAt = now.AddDays(days),
        StatusId = StatusIds.Subscription.Active,
        IsTrial = true
    };

    // The reminder due now (7 or 1 days before the end), or null when none is due or it was already sent.
    public byte? ReminderDueAt(DateTimeOffset now)
    {
        if (StatusId != StatusIds.Subscription.Active || EndsAt <= now) return null;
        var left = EndsAt - now;
        byte? due = left <= TimeSpan.FromDays(1) ? 1 : left <= TimeSpan.FromDays(7) ? 7 : null;
        return due is { } d && (LastReminderDays is null || LastReminderDays > d) ? d : null;
    }

    // The subscription that grants access right now: Active and inside its period.
    public bool GrantsAccessAt(DateTimeOffset now)
        => StatusId == StatusIds.Subscription.Active && StartsAt <= now && now < EndsAt;
}