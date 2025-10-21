using DataModel.Model.Vessel;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DataModel.Configuration.Vessel;

// This class isolates the database configuration for the VesselTypeDataModel.
public class VesselTypeEntityTypeConfiguration : IEntityTypeConfiguration<VesselTypeDataModel>
{
    public void Configure(EntityTypeBuilder<VesselTypeDataModel> b)
    {
        b.ToTable("VesselTypes");
        b.HasKey(v => v.Name);
        
        b.Property(v => v.Name)
            .ValueGeneratedNever()
            .HasMaxLength(100);
        
        b.Property(v => v.Description).HasMaxLength(500);
    }
}