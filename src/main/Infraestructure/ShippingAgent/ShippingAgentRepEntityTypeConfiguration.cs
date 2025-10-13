using DDDSample1.Domain.ShippingAgents;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace dddnetcore.Infrastructure.ShippingAgents
{
    public class ShippingAgentRepEntityTypeConfiguration : IEntityTypeConfiguration<ShippingAgentRepresentative>
    {
        public void Configure(EntityTypeBuilder<ShippingAgentRepresentative> b)
        {
            b.ToTable("ShippingAgentRepresentatives", SchemaNames.Shipping);

            b.HasKey(x => x.Id);

            b.Property(p => p.Id)
                .HasConversion(v => v.AsGuid(), g => new ShippingAgentRepId(g))
                .IsRequired();

            b.Property(p => p.FullName)
                .HasMaxLength(150)
                .IsRequired();

            b.Property(p => p.CitizenId)
                .HasMaxLength(50)
                .IsRequired();

            b.Property(p => p.Nationality)
                .HasMaxLength(50)
                .IsRequired();

            // Value Object Email (same approach as complex types in your repo)
            b.OwnsOne(p => p.Email, email =>
            {
                email.Property(e => e.Value)
                     .HasColumnName("Email")
                     .HasMaxLength(200)
                     .IsRequired();
                // unique across system
                email.HasIndex(e => e.Value).IsUnique();
            });

            b.Property(p => p.Phone).HasMaxLength(50);

            b.Property(p => p.Active).IsRequired();

            // belongs to Organization
            b.Property(p => p.OrganizationId)
                .HasConversion(v => v.AsGuid(), g => new ShippingAgentOrgId(g))
                .IsRequired();

            b.HasOne<ShippingAgentOrganization>()
             .WithMany()
             .HasForeignKey(p => p.OrganizationId)
             .OnDelete(DeleteBehavior.Restrict);
        }
    }
}
