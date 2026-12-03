using SmartMarketingPlatform.Common.Notifications;
using SmartMarketingPlatform.Common.Options;
using SmartMarketingPlatform.Data.Seed;
using SmartMarketingPlatform.Entities;
using SmartMarketingPlatform.Enums;

namespace SmartMarketingPlatform.UnitTests.Subscriptions;

public class TrialAndReminderTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 3, 10, 0, 0, TimeSpan.Zero);

    [Fact]
    public void A_trial_is_free_active_now_and_lasts_the_configured_days()
    {
        var tenant = Guid.NewGuid();

        var trial = Subscription.NewTrial(tenant, SubscriptionPlan.Basic, 30, "USD", Now);

        Assert.True(trial.IsTrial);
        Assert.Equal(0, trial.Price);
        Assert.Equal(tenant, trial.TenantId);
        Assert.Equal(SubscriptionPlan.Basic, trial.Plan);
        Assert.Equal(Now.AddDays(30), trial.EndsAt);
        Assert.True(trial.GrantsAccessAt(Now));
        Assert.False(trial.GrantsAccessAt(Now.AddDays(30)));
    }

    private static Subscription EndingIn(TimeSpan left, byte? lastReminder = null) => new()
    {
        StatusId = StatusIds.Subscription.Active,
        StartsAt = Now.AddDays(-20),
        EndsAt = Now + left,
        LastReminderDays = lastReminder
    };

    [Fact]
    public void No_reminder_while_more_than_a_week_is_left()
        => Assert.Null(EndingIn(TimeSpan.FromDays(8)).ReminderDueAt(Now));

    [Fact]
    public void The_week_reminder_is_due_inside_the_last_seven_days()
        => Assert.Equal((byte)7, EndingIn(TimeSpan.FromDays(6.5)).ReminderDueAt(Now));

    [Fact]
    public void The_week_reminder_is_sent_once()
        => Assert.Null(EndingIn(TimeSpan.FromDays(5), lastReminder: 7).ReminderDueAt(Now));

    [Fact]
    public void The_last_day_reminder_follows_the_week_one()
        => Assert.Equal((byte)1, EndingIn(TimeSpan.FromHours(20), lastReminder: 7).ReminderDueAt(Now));

    [Fact]
    public void Only_one_reminder_when_the_account_starts_close_to_the_end()
        => Assert.Equal((byte)1, EndingIn(TimeSpan.FromHours(10)).ReminderDueAt(Now));

    [Fact]
    public void No_reminder_after_the_last_one_or_after_the_end()
    {
        Assert.Null(EndingIn(TimeSpan.FromHours(5), lastReminder: 1).ReminderDueAt(Now));
        Assert.Null(EndingIn(TimeSpan.FromHours(-1)).ReminderDueAt(Now));
    }

    [Fact]
    public void A_pending_request_gets_no_reminder()
    {
        var pending = EndingIn(TimeSpan.FromDays(3));
        pending.StatusId = StatusIds.Subscription.Pending;

        Assert.Null(pending.ReminderDueAt(Now));
    }

    [Theory]
    [InlineData("admin@axiom.ps", true)]
    [InlineData("  ADMIN@axiom.ps ", true)]
    [InlineData("owner@shop.ps", false)]
    [InlineData("", false)]
    [InlineData(null, false)]
    public void Only_listed_emails_are_platform_admins(string? email, bool expected)
    {
        var options = new AppOptions { PlatformAdminEmails = ["admin@axiom.ps"] };

        Assert.Equal(expected, options.IsPlatformAdmin(email));
    }

    [Fact]
    public void Nobody_is_a_platform_admin_when_none_is_configured()
        => Assert.False(new AppOptions().IsPlatformAdmin("admin@axiom.ps"));

    [Fact]
    public void The_ending_soon_email_says_trial_or_plan_in_the_owner_language()
    {
        var trialAr = SubscriptionEmails.EndingSoon("o@shop.ps", "ar", "Smart Marketing", isTrial: true, daysLeft: 7, "https://app/settings?tab=plan");
        var planEn = SubscriptionEmails.EndingSoon("o@shop.ps", "en", "Smart Marketing", isTrial: false, daysLeft: 1, "https://app/settings?tab=plan");

        Assert.Contains("تجربتك المجانية", trialAr.Subject);
        Assert.Contains("dir=\"rtl\"", trialAr.HtmlBody);
        Assert.Equal("Your plan ends tomorrow", planEn.Subject);
        Assert.Contains("href=\"https://app/settings?tab=plan\"", planEn.HtmlBody);
    }

    [Theory]
    [InlineData(1, "بكرا")]
    [InlineData(2, "بعد يومين")]
    [InlineData(5, "بعد 5 أيام")]
    public void The_arabic_reminder_counts_days_naturally(int days, string expected)
        => Assert.EndsWith(expected, SubscriptionEmails.EndingSoon("o@shop.ps", "ar", "X", isTrial: false, days, "https://app").Subject);

    [Fact]
    public void The_admin_email_names_the_shop_and_the_amount()
    {
        var mail = SubscriptionEmails.NewRequest(["admin@axiom.ps"], "<Lina> Bakery", "lina@shop.ps",
            SubscriptionPlan.Pro, SubscriptionDuration.ThreeMonths, 120m, "USD", "https://app/admin/subscriptions");

        Assert.Equal("New subscription request: <Lina> Bakery (Pro, 120 USD)", mail.Subject);
        Assert.Contains("&lt;Lina&gt; Bakery", mail.HtmlBody);
        Assert.Contains("lina@shop.ps", mail.HtmlBody);
    }
}
