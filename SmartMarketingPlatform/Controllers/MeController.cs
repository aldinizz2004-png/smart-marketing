using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using SmartMarketingPlatform.Common.Auth;
using SmartMarketingPlatform.Common.RateLimiting;
using SmartMarketingPlatform.DTOs.Account;
using SmartMarketingPlatform.Services;

namespace SmartMarketingPlatform.Controllers;

[ApiController]
[Route("api/me")]
[ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
public class MeController(IAccountService account, IAccountDataService accountData) : ControllerBase
{
    // GET /api/me -> profile + all tenants of the user
    [HttpGet]
    [ProducesResponseType<MeResponse>(StatusCodes.Status200OK)]
    public async Task<ActionResult<MeResponse>> Get(CancellationToken cancellationToken)
        => Ok(await account.GetMeAsync(cancellationToken));

    // PATCH /api/me -> partial update (only the fields sent)
    [HttpPatch]
    [ProducesResponseType<MeResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<MeResponse>> Update(UpdateProfileRequest request, CancellationToken cancellationToken)
        => Ok(await account.UpdateMeAsync(request, cancellationToken));

    // GET /api/me/export -> a JSON file with everything the account holds
    [HttpGet("export")]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [Produces("application/json")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> Export(CancellationToken cancellationToken)
    {
        var json = await accountData.ExportAsync(cancellationToken);
        return File(json, "application/json", $"account-data-{DateTime.UtcNow:yyyyMMdd}.json");
    }

    // POST /api/me/delete { password } -> 204. The owner deletes the whole account; any other member leaves it.
    [HttpPost("delete")]
    [EnableRateLimiting(RateLimitPolicies.Auth)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Delete(DeleteAccountRequest request, CancellationToken cancellationToken)
    {
        await accountData.DeleteAsync(request, cancellationToken);
        if (RefreshCookie.IsRequested(Request))
            RefreshCookie.Clear(HttpContext);
        return NoContent();
    }
}
