using System.Net;

namespace SmartMarketingPlatform.Common.Notifications;

// The "reset your password" email, in the user's language.
public static class PasswordResetEmail
{
    public static EmailMessage Build(string to, string? fullName, string language, string link, string productName)
    {
        var name = WebUtility.HtmlEncode(string.IsNullOrWhiteSpace(fullName) ? "" : fullName.Trim());
        var href = WebUtility.HtmlEncode(link);
        var product = WebUtility.HtmlEncode(productName);

        if (language == "en")
        {
            return new EmailMessage([to], $"Reset your {productName} password", $"""
                <div dir="ltr" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">
                <p>Hi {name},</p>
                <p>Someone asked to reset the password of your {product} account. To choose a new password, open this link within one hour:</p>
                <p><a href="{href}" style="display:inline-block;padding:10px 18px;background:#14532d;color:#fff;border-radius:8px;text-decoration:none">Choose a new password</a></p>
                <p style="color:#555">If you did not ask for this, ignore this email. Your password stays the same.</p>
                </div>
                """);
        }

        return new EmailMessage([to], $"إعادة تعيين كلمة المرور في {productName}", $"""
            <div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:15px;line-height:1.8">
            <p>مرحبا {name}،</p>
            <p>وصلنا طلب لإعادة تعيين كلمة المرور لحسابك في {product}. لتختار كلمة مرور جديدة، افتح هذا الرابط خلال ساعة:</p>
            <p><a href="{href}" style="display:inline-block;padding:10px 18px;background:#14532d;color:#fff;border-radius:8px;text-decoration:none">اختر كلمة مرور جديدة</a></p>
            <p style="color:#555">إذا ما طلبت هذا، تجاهل الرسالة. كلمة المرور تبعتك ما رح تتغير.</p>
            </div>
            """);
    }
}
