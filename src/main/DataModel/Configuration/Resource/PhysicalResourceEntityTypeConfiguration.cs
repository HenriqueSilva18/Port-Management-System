// DataModel/Configuration/Resource/PhysicalResourceEntityTypeConfiguration.cs
using DataModel.Model.Resource;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DataModel.Configuration.Resource
{
    public class PhysicalResourceEntityTypeConfiguration : IEntityTypeConfiguration<PhysicalResourceDataModel>
    {
        public void Configure(EntityTypeBuilder<PhysicalResourceDataModel> builder)
        {
            builder.ToTable("PhysicalResource");
            builder.HasKey(r => r.Code);

            builder.Property(r => r.Code).HasMaxLength(20).IsRequired();
            builder.Property(r => r.Description).HasMaxLength(255).IsRequired();
            builder.Property(r => r.Type).IsRequired();
            builder.Property(r => r.Status).IsRequired();
            builder.Property(r => r.SetupTimeSeconds).IsRequired();

            builder.Property(r => r.AssignedArea).HasMaxLength(100);

            /*// Optional: configure many-to-many with Qualification (by Name/Code key)
            builder
                .HasMany< DataModel.Model.Qualification.QualificationDataModel >(r => r.RequiredQualifications)
                .WithMany(q => q.Resources);*/
        }
    }
}