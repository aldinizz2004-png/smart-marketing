using System.Data;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using SmartMarketingPlatform.Common.Auth;
using SmartMarketingPlatform.Common.Errors;
using SmartMarketingPlatform.Common.Privacy;
using SmartMarketingPlatform.Common.Secrets;
using SmartMarketingPlatform.Common.Storage;
using SmartMarketingPlatform.Data;
using SmartMarketingPlatform.DTOs.Account;
using SmartMarketingPlatform.Entities;
using SmartMarketingPlatform.Enums;

namespace SmartMarketingPlatform.Services;

public interface IAccountDataService
{
    // Everything the account holds, as one JSON document (secrets and password hashes are left out).
    Task<byte[]> ExportAsync(CancellationToken cancellationToken);

    // Owner: deletes the whole account (shops, posts, media, tokens). Anyone else: leaves the team.
    // Both need the current password.
    Task DeleteAsync(DeleteAccountRequest request, CancellationToken cancellationToken);
}

public sealed class AccountDataService(
    MarketingDbContext db,
    ICurrentUser currentUser,
    IPasswordHasher<AppUser> passwordHasher,
    IFileStorage files,
    ISecretStore secrets,
    TimeProvider clock,
    ILogger<AccountDataService> logger) : IAccountDataService
{
    public async Task<byte[]> ExportAsync(CancellationToken cancellationToken)
    {
        var plan = TenantDataPlan.For(db.Model);
        var user = await db.AppUsers.AsNoTracking().FirstOrDefaultAsync(u => u.Id == currentUser.UserId, cancellationToken)
                   ?? throw new NotFoundException("The user of this token no longer exists.");

        var tenantId = currentUser.TenantId;
        using var stream = new MemoryStream();
        await using (var json = new Utf8JsonWriter(stream, new JsonWriterOptions { Indented = true }))
        {
            json.WriteStartObject();
            json.WriteString("exportedAt", clock.GetUtcNow());
            json.WriteStartObject("account");
            json.WriteString("email", user.Email);
            json.WriteString("fullName", user.FullName);
            json.WriteString("preferredLanguage", user.PreferredLanguage);
            json.WriteString("createdAt", user.CreatedAt);
            json.WriteEndObject();

            await db.Database.OpenConnectionAsync(cancellationToken);
            try
            {
                json.WriteStartObject("data");
                foreach (var table in plan.ExportOrder)
                {
                    json.WriteStartArray(table.Name);
                    await using var command = db.Database.GetDbConnection().CreateCommand();
                    command.CommandText =
                        $"SELECT {string.Join(", ", table.Columns.Select(c => $"[a].[{c}]"))} FROM {table.Table} AS [a] WHERE {table.Predicate}";
                    command.Parameters.Add(new SqlParameter(TenantDataPlan.TenantParameter, tenantId));
                    await using var reader = await command.ExecuteReaderAsync(cancellationToken);
                    while (await reader.ReadAsync(cancellationToken))
                    {
                        json.WriteStartObject();
                        for (var i = 0; i < reader.FieldCount; i++)
                        {
                            json.WritePropertyName(reader.GetName(i));
                            WriteValue(json, reader.IsDBNull(i) ? null : reader.GetValue(i));
                        }
                        json.WriteEndObject();
                    }
                    json.WriteEndArray();
                }
                json.WriteEndObject();
            }
            finally
            {
                await db.Database.CloseConnectionAsync();
            }
            json.WriteEndObject();
        }
        return stream.ToArray();
    }

    public async Task DeleteAsync(DeleteAccountRequest request, CancellationToken cancellationToken)
    {
        var user = await db.AppUsers.FirstOrDefaultAsync(u => u.Id == currentUser.UserId, cancellationToken)
                   ?? throw new UnauthorizedException("Sign in again.");
        if (user.PasswordHash is null
            || passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password!) == PasswordVerificationResult.Failed)
            throw new BadRequestException("The password is wrong.");

        var tenantId = currentUser.TenantId;
        var membership = await db.TenantMemberships.AsNoTracking()
            .FirstOrDefaultAsync(m => m.TenantId == tenantId && m.UserId == user.Id, cancellationToken)
            ?? throw new NotFoundException("You are not a member of this account.");

        if (membership.Role == MembershipRole.Owner)
            await DeleteTenantAsync(tenantId, cancellationToken);
        else
            await LeaveTenantAsync(tenantId, user.Id, cancellationToken);

        logger.LogInformation("Account data removed for user {UserId} (tenant {TenantId}, role {Role}).", user.Id, tenantId, membership.Role);
    }

    private async Task LeaveTenantAsync(Guid tenantId, Guid userId, CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.RefreshTokens.Where(t => t.TenantId == tenantId && t.UserId == userId).ExecuteDeleteAsync(cancellationToken);
        await db.TenantMemberships.Where(m => m.TenantId == tenantId && m.UserId == userId).ExecuteDeleteAsync(cancellationToken);
        await RemoveUsersIfUnusedAsync([userId], cancellationToken);
        await transaction.CommitAsync(cancellationToken);
    }

    private async Task DeleteTenantAsync(Guid tenantId, CancellationToken cancellationToken)
    {
        var plan = TenantDataPlan.For(db.Model);

        var fileKeys = await db.MediaAssets.AsNoTracking()
            .Where(m => m.Business.TenantId == tenantId).Select(m => m.ObjectKey).ToListAsync(cancellationToken);
        var secretRefs = await db.SocialAccounts.AsNoTracking()
            .Where(s => s.Business.TenantId == tenantId && s.CredentialRef != null).Select(s => s.CredentialRef!).ToListAsync(cancellationToken);
        var memberIds = await db.TenantMemberships.AsNoTracking()
            .Where(m => m.TenantId == tenantId).Select(m => m.UserId).ToListAsync(cancellationToken);

        await using (var transaction = await db.Database.BeginTransactionAsync(cancellationToken))
        {
            foreach (var table in plan.DeleteOrder)
                await db.Database.ExecuteSqlRawAsync(
                    $"DELETE [a] FROM {table.Table} AS [a] WHERE {table.Predicate}",
                    [new SqlParameter(TenantDataPlan.TenantParameter, tenantId)], cancellationToken);

            await RemoveUsersIfUnusedAsync(memberIds, cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }

        // After the commit: a failure here leaves a stray file, never a half-deleted account.
        foreach (var key in fileKeys)
            await TryAsync(() => files.DeleteAsync(key, cancellationToken), $"file {key}");
        foreach (var reference in secretRefs)
            await TryAsync(() => secrets.DeleteAsync(reference, cancellationToken), "a social account secret");
    }

    // A user is removed only when nothing is left that belongs to them or points at them.
    private async Task RemoveUsersIfUnusedAsync(IReadOnlyCollection<Guid> userIds, CancellationToken cancellationToken)
    {
        var plan = TenantDataPlan.For(db.Model);
        var references = plan.UserReferences.Where(r => r.Table != "[RefreshTokens]").ToList();
        var unused = string.Join(" AND ", references.Select(r => $"NOT EXISTS (SELECT 1 FROM {r.Table} WHERE [{r.Column}] = @userId)"));

        foreach (var userId in userIds)
        {
            var id = new SqlParameter("@userId", userId);
            var remaining = await db.TenantMemberships.AnyAsync(m => m.UserId == userId, cancellationToken);
            if (remaining) continue;

            await db.RefreshTokens.Where(t => t.UserId == userId).ExecuteDeleteAsync(cancellationToken);
            var deleted = await db.Database.ExecuteSqlRawAsync(
                $"DELETE FROM [AppUsers] WHERE [Id] = @userId AND {unused}", [id], cancellationToken);
            if (deleted == 0)
                logger.LogInformation("User {UserId} was kept: other records still refer to them.", userId);
        }
    }

    private async Task TryAsync(Func<Task> action, string what)
    {
        try { await action(); }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Could not delete {What} after the account was deleted.", what);
        }
    }

    private static void WriteValue(Utf8JsonWriter json, object? value)
    {
        switch (value)
        {
            case null: json.WriteNullValue(); break;
            case string s: json.WriteStringValue(s); break;
            case bool b: json.WriteBooleanValue(b); break;
            case byte or short or int or long: json.WriteNumberValue(Convert.ToInt64(value)); break;
            case decimal d: json.WriteNumberValue(d); break;
            case double d: json.WriteNumberValue(d); break;
            case float f: json.WriteNumberValue(f); break;
            case Guid g: json.WriteStringValue(g); break;
            case DateTimeOffset o: json.WriteStringValue(o); break;
            case DateTime t: json.WriteStringValue(t); break;
            case byte[] bytes: json.WriteStringValue(Convert.ToBase64String(bytes)); break;
            default: json.WriteStringValue(Convert.ToString(value, System.Globalization.CultureInfo.InvariantCulture)); break;
        }
    }
}
