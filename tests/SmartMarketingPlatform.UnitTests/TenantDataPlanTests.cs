using Microsoft.EntityFrameworkCore;
using SmartMarketingPlatform.Common.Privacy;
using SmartMarketingPlatform.Data;

namespace SmartMarketingPlatform.UnitTests;

public class TenantDataPlanTests
{
    private static TenantDataPlan BuildPlan()
    {
        var options = new DbContextOptionsBuilder<MarketingDbContext>()
            .UseSqlServer("Server=.;Database=plan-test;Trusted_Connection=True;TrustServerCertificate=True")
            .Options;
        using var db = new MarketingDbContext(options);
        return TenantDataPlan.Build(db.Model);
    }

    [Fact]
    public void Every_table_is_either_tenant_data_or_listed_as_shared()
    {
        var plan = BuildPlan();
        var names = plan.DeleteOrder.Select(t => t.Name).ToHashSet();

        Assert.Contains("Tenants", names);
        Assert.Contains("Businesses", names);
        Assert.Contains("Publications", names);
        Assert.Contains("PostComments", names);
        Assert.Contains("RefreshTokens", names);
        Assert.DoesNotContain("AppUsers", names);
        Assert.DoesNotContain("Platforms", names);
    }

    [Fact]
    public void Children_are_deleted_before_their_parents()
    {
        var plan = BuildPlan();
        var position = plan.DeleteOrder.Select((t, i) => (t.Name, i)).ToDictionary(x => x.Name, x => x.i);

        Assert.True(position["PostComments"] < position["Publications"]);
        Assert.True(position["Publications"] < position["PublicationJobs"]);
        Assert.True(position["PublicationJobs"] < position["ContentItems"]);
        Assert.True(position["ContentItems"] < position["Campaigns"]);
        Assert.True(position["Campaigns"] < position["Businesses"]);
        Assert.Equal("Tenants", plan.DeleteOrder[^1].Name);
    }

    [Fact]
    public void Secrets_never_leave_in_an_export()
    {
        var plan = BuildPlan();
        var columns = plan.ExportOrder.SelectMany(t => t.Columns).ToList();

        Assert.DoesNotContain("CredentialRef", columns);
        Assert.DoesNotContain("PasswordHash", columns);
        Assert.DoesNotContain(plan.ExportOrder, t => t.Name == "RefreshTokens");
    }

    [Fact]
    public void Every_predicate_filters_by_the_tenant()
    {
        var plan = BuildPlan();
        Assert.All(plan.DeleteOrder, t => Assert.Contains(TenantDataPlan.TenantParameter, t.Predicate));
    }
}
