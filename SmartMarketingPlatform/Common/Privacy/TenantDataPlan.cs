using System.Runtime.CompilerServices;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;
using SmartMarketingPlatform.Entities;

namespace SmartMarketingPlatform.Common.Privacy;

// One table that holds data of a tenant, with the SQL condition that selects only that tenant's rows.
// The condition uses the alias [a] and the parameter @tenantId.
public sealed record TenantTable(string Name, string Table, string Predicate, IReadOnlyList<string> Columns);

// Every table that belongs to a tenant, found from the EF model instead of a hand-written list.
// A table belongs to the tenant when it has a required foreign key that leads to Tenants.
// A new table that cannot be placed fails the model tests, so account deletion and export never skip it silently.
public sealed class TenantDataPlan
{
    public const string TenantParameter = "@tenantId";

    // Reference data shared by all tenants, and the users table (handled separately).
    private static readonly HashSet<string> SharedTables = new(StringComparer.Ordinal)
    {
        "Statuses", "Platforms", "PlatformDomains", "AppUsers",
    };

    private static readonly HashSet<string> SecretColumns = new(StringComparer.Ordinal) { "CredentialRef", "PasswordHash" };
    private static readonly HashSet<string> NotExported = new(StringComparer.Ordinal) { "RefreshTokens" };

    private static readonly ConditionalWeakTable<IModel, TenantDataPlan> Cache = new();

    private TenantDataPlan(IReadOnlyList<TenantTable> deleteOrder, IReadOnlyList<(string Table, string Column)> userReferences)
    {
        DeleteOrder = deleteOrder;
        UserReferences = userReferences;
    }

    // Children first, so no foreign key is broken while rows are deleted. Tenants is last.
    public IReadOnlyList<TenantTable> DeleteOrder { get; }

    // Parents first, the natural reading order of an export.
    public IEnumerable<TenantTable> ExportOrder => DeleteOrder.Reverse().Where(t => !NotExported.Contains(t.Name));

    // Every column that points at AppUsers: a user can only be removed when none of them still refers to it.
    public IReadOnlyList<(string Table, string Column)> UserReferences { get; }

    public static TenantDataPlan For(IModel model) => Cache.GetValue(model, Build);

    public static TenantDataPlan Build(IModel model)
    {
        var entities = model.GetEntityTypes().Where(e => e.GetTableName() is not null).ToList();
        var tenant = entities.Single(e => e.ClrType == typeof(Tenant));
        var shared = entities.Where(e => SharedTables.Contains(e.GetTableName()!)).ToHashSet();

        var depth = new Dictionary<IEntityType, int> { [tenant] = 0 };
        var parentKey = new Dictionary<IEntityType, IForeignKey>();
        for (var level = 0; ; level++)
        {
            var found = new List<(IEntityType Entity, IForeignKey Key)>();
            foreach (var entity in entities)
            {
                if (depth.ContainsKey(entity) || shared.Contains(entity)) continue;
                var key = entity.GetForeignKeys().FirstOrDefault(f =>
                    f.PrincipalEntityType != entity
                    && f.IsRequired
                    && !shared.Contains(f.PrincipalEntityType)
                    && depth.TryGetValue(f.PrincipalEntityType, out var d) && d == level);
                if (key is not null) found.Add((entity, key));
            }
            if (found.Count == 0) break;
            foreach (var (entity, key) in found)
            {
                depth[entity] = level + 1;
                parentKey[entity] = key;
            }
        }

        var unplaced = entities.Where(e => !depth.ContainsKey(e) && !shared.Contains(e)).Select(e => e.GetTableName()).ToList();
        if (unplaced.Count > 0)
            throw new InvalidOperationException(
                $"These tables are not tied to a tenant and are not listed as shared: {string.Join(", ", unplaced)}. Add a required foreign key to Tenants or Businesses, or list the table in SharedTables.");

        string Predicate(IEntityType entity, string alias, int nesting)
        {
            if (entity == tenant)
                return $"[{alias}].[{Column(entity, entity.FindPrimaryKey()!.Properties.Single())}] = {TenantParameter}";

            var key = parentKey[entity];
            if (key.Properties.Count != 1)
                throw new InvalidOperationException($"{entity.GetTableName()} has a composite foreign key to {key.PrincipalEntityType.GetTableName()}, which the data plan does not support.");

            var column = Column(entity, key.Properties[0]);
            var principal = key.PrincipalEntityType;
            if (principal == tenant)
                return $"[{alias}].[{column}] = {TenantParameter}";

            var inner = $"t{nesting}";
            var principalColumn = Column(principal, key.PrincipalKey.Properties.Single());
            return $"[{alias}].[{column}] IN (SELECT [{inner}].[{principalColumn}] FROM {QualifiedTable(principal)} AS [{inner}] WHERE {Predicate(principal, inner, nesting + 1)})";
        }

        var scoped = depth.Keys.ToList();
        var remaining = scoped.ToDictionary(e => e, _ => 0);
        foreach (var entity in scoped)
            foreach (var principal in entity.GetForeignKeys().Select(k => k.PrincipalEntityType).Where(p => p != entity && remaining.ContainsKey(p)).Distinct())
                remaining[principal]++;

        var ready = new SortedSet<IEntityType>(Comparer<IEntityType>.Create((x, y) => string.CompareOrdinal(x.GetTableName(), y.GetTableName())));
        foreach (var entity in scoped.Where(e => remaining[e] == 0)) ready.Add(entity);

        var order = new List<IEntityType>();
        while (ready.Count > 0)
        {
            var next = ready.Min!;
            ready.Remove(next);
            order.Add(next);
            foreach (var principal in next.GetForeignKeys().Select(k => k.PrincipalEntityType).Where(p => p != next && remaining.ContainsKey(p)).Distinct())
                if (--remaining[principal] == 0) ready.Add(principal);
        }

        if (order.Count != scoped.Count)
            throw new InvalidOperationException(
                $"Foreign keys form a cycle between: {string.Join(", ", scoped.Except(order).Select(e => e.GetTableName()))}.");

        var tables = order.Select(e => new TenantTable(
            e.GetTableName()!,
            QualifiedTable(e),
            Predicate(e, "a", 1),
            e.GetProperties().Select(p => Column(e, p)).Where(c => !SecretColumns.Contains(c)).ToList())).ToList();

        var userReferences = entities
            .SelectMany(e => e.GetForeignKeys()
                .Where(k => k.PrincipalEntityType.ClrType == typeof(AppUser))
                .Select(k => (QualifiedTable(e), Column(e, k.Properties.Single()))))
            .ToList();

        return new TenantDataPlan(tables, userReferences);
    }

    private static string Column(IEntityType entity, IProperty property) =>
        property.GetColumnName(StoreObjectIdentifier.Table(entity.GetTableName()!, entity.GetSchema()))!;

    private static string QualifiedTable(IEntityType entity) =>
        entity.GetSchema() is { } schema ? $"[{schema}].[{entity.GetTableName()}]" : $"[{entity.GetTableName()}]";
}
