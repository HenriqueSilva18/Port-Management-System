using DataModel.Model.VisitNotification;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DataModel.Configuration.VisitNotification
{
    // Configuration for the DecisionLogEntryDataModel entity.
    public class DecisionLogEntryEntityTypeConfiguration : IEntityTypeConfiguration<DecisionLogEntryDataModel>
    {
        public void Configure(EntityTypeBuilder<DecisionLogEntryDataModel> b)
        {
            // Set the table name
            b.ToTable("DecisionLog");
            
            // Set the primary key (auto-generated long Id)
            b.HasKey(dl => dl.Id);
            b.Property(dl => dl.Id).ValueGeneratedOnAdd(); // Explicitly auto-generated
            
            // Configure properties
            b.Property(dl => dl.Timestamp).IsRequired();
            
            b.Property(dl => dl.OfficerId) // Stores the Identifier.Value
                .HasMaxLength(60)
                .IsRequired();
            
            b.Property(dl => dl.ReasonOrDockInfo) // Stores rejection reason OR assigned dock ID
                .HasMaxLength(500); 
            
            b.Property(dl => dl.DecisionOutcome).IsRequired(); // Enum maps directly

            // Foreign Key: Links back to the Notification
            b.Property(dl => dl.NotificationId)
                .IsRequired()
                .HasMaxLength(60);

            // Relationship: DecisionLogEntry belongs to one Notification
            // If the Notification is deleted, its logs are deleted too.
            b.HasOne(dl => dl.Notification)
                .WithMany(n => n.DecisionLog)
                .HasForeignKey(dl => dl.NotificationId)
                .OnDelete(DeleteBehavior.Cascade);
        }
    }
}