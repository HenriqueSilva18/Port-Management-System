using DataModel.Model.VisitNotification;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DataModel.Configuration.VisitNotification
{
    // Entity Type Configuration for VisitExecutionDataModel.
    public class VisitExecutionEntityTypeConfiguration : IEntityTypeConfiguration<VisitExecutionDataModel>
    {
        public void Configure(EntityTypeBuilder<VisitExecutionDataModel> builder)
        {
            // Table name
            builder.ToTable("VisitExecutions");

            // Primary Key
            builder.HasKey(e => e.Id);

            // Properties
            builder.Property(e => e.Id)
                .IsRequired()
                .HasMaxLength(10);

            builder.Property(e => e.NotificationId)
                .IsRequired()
                .HasMaxLength(10);

            builder.Property(e => e.VesselIMO)
                .IsRequired()
                .HasMaxLength(10);

            builder.Property(e => e.ActualArrivalTime)
                .IsRequired();

            builder.Property(e => e.CreatorId)
                .IsRequired()
                .HasMaxLength(20);

            builder.Property(e => e.Status)
                .IsRequired()
                .HasConversion<string>();

            builder.Property(e => e.CreatedAt)
                .IsRequired();
        }
    }
}
