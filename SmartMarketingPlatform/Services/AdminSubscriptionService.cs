using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using SmartMarketingPlatform.Common.Errors;
using SmartMarketingPlatform.Common.Notifications;
using SmartMarketingPlatform.Common.Options;
using SmartMarketingPlatform.Common.Pagination;
using SmartMarketingPlatform.Common.Statuses;
using SmartMarketingPlatform.Data;
using SmartMarketingPlatform.Data.Seed;
using SmartMarketingPlatform.DTOs.Subscriptions;
using SmartMarketingPlatform.Entities;
using SmartMarketingPlatform.Enums;

namespace SmartMarketingPlatform.Services;

// For the company running the platform: sees every tenant's requests and confirms payments.
public interface IAdminSubscriptionService
{
    Task<PagedResult<AdminSubscriptionResponse>> ListAsync(string? status, PageQuery page, CancellationToken cancellationToken);
    Task<AdminSubscriptionResponse> ActivateAsync(Guid id, ActivateSubscriptionRequest request, CancellationToken cancellationToken);
}

public sealed class AdminSubscriptionService(
    MarketingDbContext db,
    StatusCatalog statuses,
    IEmailSender email,
    IOptions<AppOptions> appOptions,
    TimeProvider clock,
    ILogger<AdminSubscriptionService> logger) : IAdminSubscriptionService
{
    public async Task<PagedResult<AdminSubscriptionResponse>> ListAsync(string? status, PageQuery page, CancellationToken cancellationToken)
    {
        var statusId = (status ?? "Pending") switch
        {
            "Pending" => StatusIds.Subscription.Pending,
            "Active" => StatusIds.Subscription.Active,
            "Canceled" => StatusIds.Subscription.Canceled,
            _ => throw new BadRequestException("Status must be Pending, Active or Canceled.")
        };

        var result = await db.Subscriptions.AsNoTracking()
            .Where(s => s.StatusId == statusId)
            .OrderByDescending(s => s.CreatedAt).ThenByDescending(s => s.Id)
            .Select(s => new Row(s, s.Tenant.Name,
                s.Tenant.Memberships.Where(m => m.Role == MembershipRole.Owner).Select(m => m.User.FullName).FirstOrDefault(),
                s.Tenant.Memberships.Where(m => m.Role == MembershipRole.Owner).Select(m => m.User.Email).FirstOrDefault()))
            .ToPagedResultAsync(page, cancellationToken);

        return result.Map(ToResponse);
    }

    public async Task<AdminSubscriptionResponse> ActivateAsync(Guid id, ActivateSubscriptionRequest request, CancellationToken cancellationToken)
    {
        var subscription = await db.Subscriptions.Include(s => s.Tenant).FirstOrDefaultAsync(s => s.Id == id, cancellationToken)
                           ?? throw new NotFoundException("Subscription not found.");
        if (subscription.StatusId != StatusIds.Subscription.Pending)
            throw new ConflictException("Only a subscription that is awaiting payment can be activated.");

        var reference = request.PaymentReference!.Trim();
        if (await db.Subscriptions.AnyAsync(s => s.PaymentReference == reference, cancellationToken))
            throw new ConflictException("This payment reference was already used.");

        // A renewal starts when the period it renews ends (or now, if that already passed).
        // Anything else starts at the moment of payment, and ends a running free trial.
        var now = clock.GetUtcNow();
        var startsAt = now;
        if (subscription.RenewedFromSubscriptionId is { } previousId)
        {
            var previousEndsAt = await db.Subscriptions.Where(s => s.Id == previousId).Select(s => s.EndsAt).FirstAsync(cancellationToken);
            if (previousEndsAt > now) startsAt = previousEndsAt;
        }
        else
        {
            await db.Subscriptions
                .Where(s => s.TenantId == subscription.TenantId && s.IsTrial && s.EndsAt > now)
                .ExecuteUpdateAsync(s => s.SetProperty(t => t.EndsAt, now), cancellationToken);
        }

        subscription.StartsAt = startsAt;
        subscription.EndsAt = Subscription.CalculateEndsAt(startsAt, subscription.Duration);
        subscription.PaymentReference = reference;
        subscription.StatusId = StatusIds.Subscription.Active;
        await db.SaveChangesAsync(cancellationToken);
        logger.LogInformation("Subscription {Id} of tenant {TenantId} activated with reference {Reference}.", subscription.Id, subscription.TenantId, reference);

        await TellOwnersAsync(subscription, cancellationToken);
        return (await ListOneAsync(subscription.Id, cancellationToken))!;
    }

    private async Task TellOwnersAsync(Subscription subscription, CancellationToken cancellationToken)
    {
        var options = appOptions.Value;
        var owners = await db.TenantMemberships
            .Where(m => m.TenantId == subscription.TenantId && m.Role == MembershipRole.Owner && m.StatusId == StatusIds.Membership.Active)
            .Select(m => new { m.User.Email, m.User.PreferredLanguage })
            .ToListAsync(cancellationToken);
        foreach (var owner in owners)
        {
            try
            {
                await email.SendAsync(SubscriptionEmails.Activated(owner.Email, owner.PreferredLanguage, options.ProductName,
                    subscription.Plan, subscription.EndsAt, options.WebBaseUrl), cancellationToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogError(ex, "Could not email the owner of tenant {TenantId} about the activation.", subscription.TenantId);
            }
        }
    }

    private async Task<AdminSubscriptionResponse?> ListOneAsync(Guid id, CancellationToken cancellationToken)
    {
        var row = await db.Subscriptions.AsNoTracking()
            .Where(s => s.Id == id)
            .Select(s => new Row(s, s.Tenant.Name,
                s.Tenant.Memberships.Where(m => m.Role == MembershipRole.Owner).Select(m => m.User.FullName).FirstOrDefault(),
                s.Tenant.Memberships.Where(m => m.Role == MembershipRole.Owner).Select(m => m.User.Email).FirstOrDefault()))
            .FirstOrDefaultAsync(cancellationToken);
        return row is null ? null : ToResponse(row);
    }

    private sealed record Row(Subscription S, string TenantName, string? OwnerName, string? OwnerEmail);

    private AdminSubscriptionResponse ToResponse(Row r) => new(
        r.S.Id, r.S.TenantId, r.TenantName, r.OwnerName, r.OwnerEmail,
        r.S.Plan, r.S.Duration, r.S.Price, r.S.Currency, statuses.Describe(r.S.StatusId),
        r.S.IsTrial, r.S.PaymentReference, r.S.StartsAt, r.S.EndsAt, r.S.CreatedAt);
}
