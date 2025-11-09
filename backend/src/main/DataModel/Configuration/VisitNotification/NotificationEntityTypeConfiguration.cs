using DataModel.Model.VisitNotification;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DataModel.Configuration.VisitNotification
{
    // Configuration for the NotificationDataModel aggregate root.
    public class NotificationEntityTypeConfiguration : IEntityTypeConfiguration<NotificationDataModel>
    {
        public void Configure(EntityTypeBuilder<NotificationDataModel> b)
        {
            // Set the table name
            b.ToTable("Notifications");
            
            // Set the primary key
            b.HasKey(n => n.Id);
            
            // Configure the primary key property
            b.Property(n => n.Id)
                .ValueGeneratedNever()
                .HasMaxLength(60);

            // Configure Foreign Keys/Identifiers
            b.Property(n => n.RepresentativeId).HasMaxLength(60).IsRequired();
            b.Property(n => n.OrganizationId).HasMaxLength(60).IsRequired();
            b.Property(n => n.VesselIMO).HasMaxLength(15).IsRequired();

            // Configure Data Fields
            b.Property(n => n.CargoVolume).IsRequired();
            b.Property(n => n.SpecialRequirements).HasMaxLength(1000);
            b.Property(n => n.ExpectedArrival).IsRequired();
            b.Property(n => n.ExpectedDeparture).IsRequired();
            b.Property(n => n.CargoType).IsRequired();

            // Configure Status and Decision Fields
            b.Property(n => n.Status).IsRequired();
            b.Property(n => n.AssignedDock).HasMaxLength(60);
            b.Property(n => n.RejectionReason).HasMaxLength(500);

            // Configure Flattened Crew Information
            b.Property(n => n.CaptainName).HasMaxLength(100).IsRequired();
            b.Property(n => n.NumCrewMembers).IsRequired();
            
            // Define the other side of the one-to-many relationship
            b.HasMany(n => n.DecisionLog)
                .WithOne(dl => dl.Notification)
                .HasForeignKey(dl => dl.NotificationId)
                .OnDelete(DeleteBehavior.Cascade);
        }
    }
}