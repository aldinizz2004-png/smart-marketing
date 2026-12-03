using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SmartMarketingPlatform.Migrations
{
    /// <inheritdoc />
    public partial class AddSubscriptionTrial : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsTrial",
                table: "Subscriptions",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<byte>(
                name: "LastReminderDays",
                table: "Subscriptions",
                type: "tinyint",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "UX_Subscriptions_OneTrialPerTenant",
                table: "Subscriptions",
                column: "TenantId",
                unique: true,
                filter: "[IsTrial] = 1");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "UX_Subscriptions_OneTrialPerTenant",
                table: "Subscriptions");

            migrationBuilder.DropColumn(
                name: "IsTrial",
                table: "Subscriptions");

            migrationBuilder.DropColumn(
                name: "LastReminderDays",
                table: "Subscriptions");
        }
    }
}
