using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SmartMarketingPlatform.Common.Auth;
using SmartMarketingPlatform.Common.Pagination;
using SmartMarketingPlatform.DTOs.Subscriptions;
using SmartMarketingPlatform.Services;

namespace SmartMarketingPlatform.Controllers;

// Only for the platform admins listed in App:PlatformAdminEmails (not for shop owners).
[ApiController]
[Route("api/admin/subscriptions")]
[Authorize(Policy = Policies.PlatformAdmin)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
public class AdminSubscriptionsController(IAdminSubscriptionService subscriptions) : ControllerBase
{
    // GET /api/admin/subscriptions?status=Pending -> requests waiting for a payment, newest first
    [HttpGet]
    [ProducesResponseType<PagedResult<AdminSubscriptionResponse>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<PagedResult<AdminSubscriptionResponse>>> List([FromQuery] string? status, [FromQuery] PageQuery paging, CancellationToken cancellationToken)
        => Ok(await subscriptions.ListAsync(status, paging, cancellationToken));

    // POST /api/admin/subscriptions/{id}/activate { paymentReference } -> the payment arrived: Pending -> Active
    [HttpPost("{id}/activate")]
    [ProducesResponseType<AdminSubscriptionResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AdminSubscriptionResponse>> Activate(Guid id, ActivateSubscriptionRequest request, CancellationToken cancellationToken)
        => Ok(await subscriptions.ActivateAsync(id, request, cancellationToken));
}
