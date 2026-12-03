using SmartMarketingPlatform.Services;

namespace SmartMarketingPlatform.Workers;

// Once an hour: "your trial/plan ends soon" emails. Safe across restarts: each reminder is marked when sent.
public sealed class SubscriptionReminderWorker(
    IServiceScopeFactory scopeFactory,
    TimeProvider clock,
    ILogger<SubscriptionReminderWorker> logger) : BackgroundService
{
    private static readonly TimeSpan Every = TimeSpan.FromHours(1);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        logger.LogInformation("Subscription reminder worker started (every {Hours} h).", Every.TotalHours);
        using var timer = new PeriodicTimer(Every, clock);
        do
        {
            try
            {
                using var scope = scopeFactory.CreateScope();
                var sent = await scope.ServiceProvider.GetRequiredService<ISubscriptionReminderService>().SendDueRemindersAsync(stoppingToken);
                if (sent > 0) logger.LogInformation("Sent {Count} subscription reminder(s).", sent);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogError(ex, "Subscription reminder run failed; it will run again later.");
            }
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
