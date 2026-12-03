using SmartMarketingPlatform.Common.Pagination;
using SmartMarketingPlatform.DTOs.Subscriptions;

namespace SmartMarketingPlatform.Services;

// Subscriptions of the current tenant. History is never overwritten:
// every period (and every renewal) is its own row.
public interface ISubscriptionService
{
    Task<PagedResult<SubscriptionResponse>> GetHistoryAsync(PageQuery page, CancellationToken cancellationToken);
    Task<SubscriptionResponse> GetAsync(Guid id, CancellationToken cancellationToken);
    Task<SubscriptionResponse?> FindCurrentAsync(CancellationToken cancellationToken);

    // The free trial, for an account created before trials existed (new accounts get it at sign-up).
    Task<SubscriptionResponse> StartTrialAsync(CancellationToken cancellationToken);

    // A request for a paid plan: Pending until a platform admin confirms the payment.
    Task<SubscriptionResponse> CreateAsync(CreateSubscriptionRequest request, CancellationToken cancellationToken);
    Task<SubscriptionResponse> CancelAsync(Guid id, CancellationToken cancellationToken);

    IReadOnlyList<PlanResponse> GetPlans();
}
