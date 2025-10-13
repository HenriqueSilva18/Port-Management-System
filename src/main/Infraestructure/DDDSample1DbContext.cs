using DDDSample1.Domain.ShippingAgents;
using dddnetcore.Infrastructure.ShippingAgents; // note the namespace
using Microsoft.EntityFrameworkCore;

namespace dddnetcore.Infrastructure
{
    public class DDDSample1DbContext : DbContext
    {
        public DDDSample1DbContext(DbContextOptions options) : base(options) { }

        public DbSet<ShippingAgentOrganization> ShippingAgentOrganizations { get; set; }
        public DbSet<ShippingAgentRepresentative> ShippingAgentRepresentatives { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // keep the same logic as Categories/Families/Products
            modelBuilder.ApplyConfiguration(new ShippingAgentOrgEntityTypeConfiguration());
            modelBuilder.ApplyConfiguration(new ShippingAgentRepEntityTypeConfiguration());
        }
    }
}
