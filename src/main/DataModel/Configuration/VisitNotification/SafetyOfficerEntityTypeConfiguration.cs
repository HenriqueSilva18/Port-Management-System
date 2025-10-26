using DataModel.Model.VisitNotification;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DataModel.Configuration.VisitNotification
{
    // Configuration for the SafetyOfficerDataModel entity.
    public class SafetyOfficerEntityTypeConfiguration : IEntityTypeConfiguration<SafetyOfficerDataModel>
    {
        public void Configure(EntityTypeBuilder<SafetyOfficerDataModel> b)
        {
            // Set the table name
            b.ToTable("SafetyOfficers");
            
            // Set the primary key
            b.HasKey(so => so.Id);
            
            // Configure the primary key property (Application-Assigned ID: SAFxxxxxx)
            b.Property(so => so.Id)
                .ValueGeneratedNever() // We provide the ID
                .HasMaxLength(60);

            // Configure properties
            b.Property(so => so.Name)
                .HasMaxLength(100)
                .IsRequired();
            
            b.Property(so => so.Nationality) // <-- Changed
                .HasMaxLength(100)
                .IsRequired();

            // Foreign Key: Links back to the Notification
            b.Property(so => so.NotificationId)
                .IsRequired()
                .HasMaxLength(60); 

            // Relationship: SafetyOfficer belongs to one Notification
            // If the Notification is deleted, its SafetyOfficers are deleted too.
            b.HasOne(so => so.Notification)
                .WithMany(n => n.SafetyOfficers)
                .HasForeignKey(so => so.NotificationId)
                .OnDelete(DeleteBehavior.Cascade);
        }
    }
}