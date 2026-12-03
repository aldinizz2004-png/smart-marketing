using System.Globalization;
using System.Net;
using SmartMarketingPlatform.Enums;

namespace SmartMarketingPlatform.Common.Notifications;

// Emails about subscriptions: to the platform admins (a new request to confirm) and to shop owners.
public static class SubscriptionEmails
{
    public static EmailMessage NewRequest(IReadOnlyList<string> admins, string tenantName, string? ownerEmail,
        SubscriptionPlan plan, SubscriptionDuration duration, decimal price, string currency, string adminLink)
    {
        var amount = price.ToString("0.##", CultureInfo.InvariantCulture) + " " + currency;
        return new EmailMessage(admins, $"New subscription request: {tenantName} ({plan}, {amount})", $"""
            <div dir="ltr" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">
            <p><b>{Encode(tenantName)}</b> chose the <b>{plan}</b> plan for <b>{duration}</b>: <b>{Encode(amount)}</b>.</p>
            <p>Owner: {Encode(ownerEmail ?? "-")}</p>
            <p>When the payment arrives, activate it here: <a href="{Encode(adminLink)}">{Encode(adminLink)}</a></p>
            </div>
            """);
    }

    public static EmailMessage Activated(string to, string language, string productName, SubscriptionPlan plan, DateTimeOffset endsAt, string link)
    {
        var date = endsAt.ToString("d MMM yyyy", CultureInfo.GetCultureInfo(language == "en" ? "en-GB" : "ar-PS-u-nu-latn"));
        return language == "en"
            ? Message(to, "ltr", $"Your {productName} plan is active",
                $"<p>We received your payment. Your <b>{plan}</b> plan is active until <b>{Encode(date)}</b>.</p>",
                link, "Open the platform")
            : Message(to, "rtl", $"باقتك في {productName} صارت فعّالة",
                $"<p>وصلتنا دفعتك. باقتك (<b>{plan}</b>) فعّالة لحد <b>{Encode(date)}</b>.</p>",
                link, "افتح المنصة");
    }

    public static EmailMessage EndingSoon(string to, string language, string productName, bool isTrial, int daysLeft, string link)
    {
        if (language == "en")
        {
            var what = isTrial ? "Your free trial" : "Your plan";
            var when = daysLeft <= 1 ? "tomorrow" : $"in {daysLeft} days";
            return Message(to, "ltr", $"{what} ends {when}",
                $"<p>{what} on {Encode(productName)} ends {when}. Choose a plan now so your posts and replies keep running without a break.</p>",
                link, "Choose a plan");
        }

        var whatAr = isTrial ? "تجربتك المجانية" : "باقتك";
        var whenAr = daysLeft switch
        {
            <= 1 => "بكرا",
            2 => "بعد يومين",
            <= 10 => $"بعد {daysLeft} أيام",
            _ => $"بعد {daysLeft} يوم"
        };
        return Message(to, "rtl", $"{whatAr} بتخلص {whenAr}",
            $"<p>{whatAr} في {Encode(productName)} بتخلص {whenAr}. اختار باقة هلأ عشان منشوراتك وردودك تضل شغّالة بدون انقطاع.</p>",
            link, "اختار باقة");
    }

    private static EmailMessage Message(string to, string dir, string subject, string bodyHtml, string link, string button) =>
        new([to], subject, $"""
            <div dir="{dir}" style="font-family:Tahoma,Arial,sans-serif;font-size:15px;line-height:1.8">
            {bodyHtml}
            <p><a href="{Encode(link)}" style="display:inline-block;padding:10px 18px;background:#14532d;color:#fff;border-radius:8px;text-decoration:none">{button}</a></p>
            </div>
            """);

    private static string Encode(string value) => WebUtility.HtmlEncode(value);
}
