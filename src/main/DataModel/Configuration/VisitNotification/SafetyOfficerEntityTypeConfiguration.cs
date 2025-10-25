using DataModel.Model.VisitNotification;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DataModel.Configuration.VisitNotification
{
    // // Configuration for the SafetyOfficerDataModel entity.
    public class SafetyOfficerEntityTypeConfiguration : IEntityTypeConfiguration<SafetyOfficerDataModel>
    {
        public void Configure(EntityTypeBuilder<SafetyOfficerDataModel> b)
        {
            // // Set the table name
            b.ToTable("SafetyOfficers");
            
            // // Set the primary key (auto-generated long Id)
            b.HasKey(so => so.Id);

            // // Configure properties
            b.Property(so => so.Name)
                .HasMaxLength(100)
                .IsRequired();
            
            b.Property(so => so.CertificationNumber)
                .HasMaxLength(50)
                .IsRequired();

            // // Foreign Key: Links back to the Notification
            b.Property(so => so.NotificationId)
                .IsRequired()
                .HasMaxLength(60); 

            // // Relationship: SafetyOfficer belongs to one Notification
            b.HasOne(so => so.Notification)
                .WithMany(n => n.SafetyOfficers)
                .HasForeignKey(so => so.NotificationId)
                .OnDelete(DeleteBehavior.Cascade);
        }
    }
}