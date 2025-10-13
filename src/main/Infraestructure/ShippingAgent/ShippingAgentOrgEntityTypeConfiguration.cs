using DDDSample1.Domain.ShippingAgents;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace dddnetcore.Infrastructure.ShippingAgents
{
    // Mirrors Families/FamilyEntityTypeConfiguration.cs style
    public class ShippingAgentOrgEntityTypeConfiguration : IEntityTypeConfiguration<ShippingAgentOrganization>
    {
        public void Configure(EntityTypeBuilder<ShippingAgentOrganization> b)
        {
            // same pattern: ToTable("<Name>", SchemaNames.<schema>)
            b.ToTable("ShippingAgentOrganizations", SchemaNames.Shipping);

            b.HasKey(x => x.Id);

            // EntityId <-> Guid conversion (same as your repo)
            b.Property(p => p.Id)
                .HasConversion(v => v.AsGuid(), g => new ShippingAgentOrgId(g))
                .IsRequired();

            b.Property(p => p.LegalName)
                .HasMaxLength(200)
                .IsRequired();

            b.Property(p => p.AlternativeName)
                .HasMaxLength(200);

            b.Property(p => p.Address)
                .HasMaxLength(300);

            b.Property(p => p.TaxNumber)
                .HasMaxLength(50)
                .IsRequired();

            // AC: TaxNumber must be unique
            b.HasIndex(p => p.TaxNumber).IsUnique();

            b.Property(p => p.Active).IsRequired();
        }
    }
}
