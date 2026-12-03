using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using SmartMarketingPlatform.Common.Notifications;
using SmartMarketingPlatform.Common.Options;
using SmartMarketingPlatform.Data;
using SmartMarketingPlatform.Data.Seed;
using SmartMarketingPlatform.Enums;

namespace SmartMarketingPlatform.Services;

// Emails the owners 7 days and 1 day before their access ends, unless a next period is already paid.
public interface ISubscriptionReminderService
{
    Task<int> SendDueRemindersAsync(CancellationToken cancellationToken);
}

public sealed class SubscriptionReminderService(
    MarketingDbContext db,
    IEmailSender email,
    IOptions<AppOptions> appOptions,
    TimeProvider clock,
    ILogger<SubscriptionReminderService> logger) : ISubscriptionReminderService
{
    private const int MaxPerRun = 100;

    public async Task<int> SendDueRemindersAsync(CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        var inAWeek = now.AddDays(7);
        var candidates = await db.Subscriptions
            .Where(s => s.StatusId == StatusIds.Subscription.Active && s.EndsAt > now && s.EndsAt <= inAWeek
                        && (s.LastReminderDays == null || s.LastReminderDays > 1)
                        // Nothing paid that continues after this one.
                        && !db.Subscriptions.Any(n => n.TenantId == s.TenantId && n.Id != s.Id
                                                      && n.StatusId == StatusIds.Subscription.Active && n.EndsAt > s.EndsAt))
            .OrderBy(s => s.EndsAt)
            .Take(MaxPerRun)
            .ToListAsync(cancellationToken);

        var options = appOptions.Value;
        var link = $"{options.WebBaseUrl.TrimEnd('/')}/settings?tab=plan";
        var sent = 0;
        foreach (var subscription in candidates)
        {
            if (subscription.ReminderDueAt(now) is not { } days) continue;

            var owners = await db.TenantMemberships
                .Where(m => m.TenantId == subscription.TenantId && m.Role == MembershipRole.Owner && m.StatusId == StatusIds.Membership.Active)
                .Select(m => new { m.User.Email, m.User.PreferredLanguage })
                .ToListAsync(cancellationToken);
            try
            {
                var daysLeft = Math.Max(1, (int)Math.Ceiling((subscription.EndsAt - now).TotalDays));
                foreach (var owner in owners)
                    await email.SendAsync(SubscriptionEmails.EndingSoon(owner.Email, owner.PreferredLanguage, options.ProductName,
                        subscription.IsTrial, daysLeft, link), cancellationToken);

                subscription.LastReminderDays = days;
                await db.SaveChangesAsync(cancellationToken);
                sent++;
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                // Not marked as sent: the next run tries again.
                logger.LogError(ex, "Could not send the ending-soon reminder for subscription {Id}.", subscription.Id);
            }
        }
        return sent;
    }
}
