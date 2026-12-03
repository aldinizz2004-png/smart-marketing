using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using SmartMarketingPlatform.Common.Auth;
using SmartMarketingPlatform.Common.Errors;
using SmartMarketingPlatform.Common.Notifications;
using SmartMarketingPlatform.Common.Options;
using SmartMarketingPlatform.Common.Pagination;
using SmartMarketingPlatform.Common.Statuses;
using SmartMarketingPlatform.Common.Subscriptions;
using SmartMarketingPlatform.Data;
using SmartMarketingPlatform.Data.Seed;
using SmartMarketingPlatform.DTOs.Subscriptions;
using SmartMarketingPlatform.Entities;
using SmartMarketingPlatform.Enums;

namespace SmartMarketingPlatform.Services;

// Life cycle: Pending (created, waiting for payment) -> Active (paid) ; Pending -> Canceled.
// A new account starts with an Active free trial. Only a platform admin marks a period as paid
// (AdminSubscriptionService): a customer can ask for a plan, never activate it themselves.
// A renewal is created while a paid period is still running and starts when that period ends.
// Access is decided by time (Subscription.GrantsAccessAt), so no job is needed to "start" a renewal.
public sealed class SubscriptionService(
    MarketingDbContext db,
    ICurrentUser currentUser,
    StatusCatalog statuses,
    IOptions<SubscriptionPricingOptions> pricing,
    IOptions<AppOptions> appOptions,
    IPlanLimits planLimits,
    IEmailSender email,
    TimeProvider clock,
    ILogger<SubscriptionService> logger) : ISubscriptionService
{
    public async Task<PagedResult<SubscriptionResponse>> GetHistoryAsync(PageQuery page, CancellationToken cancellationToken)
    {
        var result = await TenantSubscriptions().AsNoTracking()
            .OrderByDescending(s => s.CreatedAt).ThenByDescending(s => s.Id)
            .ToPagedResultAsync(page, cancellationToken);

        var now = clock.GetUtcNow();
        return result.Map(s => ToResponse(s, now));
    }

    public async Task<SubscriptionResponse> GetAsync(Guid id, CancellationToken cancellationToken)
        => ToResponse(await LoadAsync(id, cancellationToken), clock.GetUtcNow());

    public async Task<SubscriptionResponse?> FindCurrentAsync(CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        var current = await TenantSubscriptions().AsNoTracking()
            .Where(s => s.StatusId == StatusIds.Subscription.Active && s.StartsAt <= now && s.EndsAt > now)
            .OrderByDescending(s => s.EndsAt)
            .FirstOrDefaultAsync(cancellationToken);

        return current is null ? null : ToResponse(current, now);
    }

    public async Task<SubscriptionResponse> StartTrialAsync(CancellationToken cancellationToken)
    {
        var trial = pricing.Value.Trial;
        if (trial.Days <= 0)
            throw new BadRequestException("Free trials are not offered.");

        // Only for an account that never had a trial or a paid period.
        if (await TenantSubscriptions().AnyAsync(s => s.IsTrial || s.StatusId == StatusIds.Subscription.Active, cancellationToken))
            throw new ConflictException("This account already used its free trial.");

        var now = clock.GetUtcNow();
        var subscription = Subscription.NewTrial(currentUser.TenantId, trial.Plan, trial.Days, pricing.Value.Currency, now);
        db.Subscriptions.Add(subscription);
        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException)
        {
            // Two clicks at once: the unique index lets only one trial in.
            throw new ConflictException("This account already used its free trial.");
        }
        return ToResponse(subscription, now);
    }

    public async Task<SubscriptionResponse> CreateAsync(CreateSubscriptionRequest request, CancellationToken cancellationToken)
    {
        var plan = request.Plan ?? SubscriptionPlan.Basic;
        var duration = request.Duration!.Value;
        if (!pricing.Value.Plans.TryGetValue(plan, out var planOptions) || !planOptions.Prices.TryGetValue(duration, out var price))
            throw new BadRequestException($"No price is configured for the {plan} plan for {duration}.");

        if (await TenantSubscriptions().AnyAsync(s => s.StatusId == StatusIds.Subscription.Pending, cancellationToken))
            throw new ConflictException("A subscription is already awaiting payment. Wait for it to be confirmed, or cancel it first.");

        // If a paid period is still running (or waiting to start), the new one is its renewal.
        // A free trial is not renewed: a paid plan replaces it as soon as it is paid.
        var now = clock.GetUtcNow();
        var latestPaid = await TenantSubscriptions()
            .Where(s => s.StatusId == StatusIds.Subscription.Active && !s.IsTrial && s.EndsAt > now)
            .OrderByDescending(s => s.EndsAt)
            .FirstOrDefaultAsync(cancellationToken);

        var startsAt = latestPaid?.EndsAt ?? now;   // final dates are set on activation
        var subscription = new Subscription
        {
            TenantId = currentUser.TenantId,
            Plan = plan,
            Duration = duration,
            Price = price,
            Currency = pricing.Value.Currency,
            StartsAt = startsAt,
            EndsAt = Subscription.CalculateEndsAt(startsAt, duration),
            StatusId = StatusIds.Subscription.Pending,
            RenewedFromSubscriptionId = latestPaid?.Id
        };

        db.Subscriptions.Add(subscription);
        await db.SaveChangesAsync(cancellationToken);
        await NotifyAdminsAsync(subscription, cancellationToken);
        return ToResponse(subscription, now);
    }

    public async Task<SubscriptionResponse> CancelAsync(Guid id, CancellationToken cancellationToken)
    {
        var subscription = await LoadAsync(id, cancellationToken);

        // A paid period is cancelled through a refund, not here.
        if (subscription.StatusId != StatusIds.Subscription.Pending)
            throw new ConflictException("Only a subscription that is awaiting payment can be canceled.");

        var now = clock.GetUtcNow();
        subscription.StatusId = StatusIds.Subscription.Canceled;
        subscription.CanceledAt = now;
        // It was never paid, so it is not a real renewal: free the period for a new renewal
        // (the unique index allows only one renewal per period).
        subscription.RenewedFromSubscriptionId = null;

        await db.SaveChangesAsync(cancellationToken);
        return ToResponse(subscription, now);
    }

    public IReadOnlyList<PlanResponse> GetPlans() => pricing.Value.Plans
        .OrderBy(p => p.Key)
        .Select(p => new PlanResponse(p.Key, p.Value.MaxPostsPerDay, pricing.Value.Currency, p.Value.Prices))
        .ToList();

    // The admins learn about a request right away, so the customer does not wait for someone to look.
    private async Task NotifyAdminsAsync(Subscription subscription, CancellationToken cancellationToken)
    {
        var options = appOptions.Value;
        if (options.PlatformAdminEmails.Length == 0)
        {
            logger.LogWarning("Subscription {Id} is waiting for payment, but no platform admin email is configured (App:PlatformAdminEmails).", subscription.Id);
            return;
        }
        try
        {
            var tenantName = await db.Tenants.Where(t => t.Id == subscription.TenantId).Select(t => t.Name).FirstAsync(cancellationToken);
            var ownerEmail = await db.TenantMemberships
                .Where(m => m.TenantId == subscription.TenantId && m.Role == MembershipRole.Owner)
                .Select(m => m.User.Email).FirstOrDefaultAsync(cancellationToken);
            await email.SendAsync(SubscriptionEmails.NewRequest(options.PlatformAdminEmails, tenantName, ownerEmail,
                subscription.Plan, subscription.Duration, subscription.Price, subscription.Currency,
                $"{options.WebBaseUrl.TrimEnd('/')}/admin/subscriptions"), cancellationToken);
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogError(ex, "Could not email the platform admins about subscription {Id}.", subscription.Id);
        }
    }

    // Every query starts from the token's tenant.
    private IQueryable<Subscription> TenantSubscriptions() =>
        db.Subscriptions.Where(s => s.TenantId == currentUser.TenantId);

    private async Task<Subscription> LoadAsync(Guid id, CancellationToken cancellationToken) =>
        await TenantSubscriptions().FirstOrDefaultAsync(s => s.Id == id, cancellationToken)
        ?? throw new NotFoundException("Subscription not found.");

    private SubscriptionResponse ToResponse(Subscription s, DateTimeOffset now) => new(
        s.Id,
        s.Plan,
        planLimits.Describe(s.Plan).MaxPostsPerDay,
        s.Duration,
        s.Price,
        s.Currency,
        s.StartsAt,
        s.EndsAt,
        statuses.Describe(s.StatusId),
        s.RenewedFromSubscriptionId,
        s.CanceledAt,
        s.GrantsAccessAt(now),
        s.CreatedAt,
        s.IsTrial);
}
