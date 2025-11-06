using DataModel.Model.Dock;
using DataModel.Model.Vessel;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DataModel.Configuration.Dock;

// This class isolates the database configuration for the DockDataModel.
public class DockEntityTypeConfiguration : IEntityTypeConfiguration<DockDataModel>
{
    public void Configure(EntityTypeBuilder<DockDataModel> b)
    {
        // Set the table name
        b.ToTable("Docks");
        
        // Set the primary key
        b.HasKey(d => d.Id);
        
        // Configure the primary key property
        b.Property(d => d.Id)
            .ValueGeneratedNever()
            .HasMaxLength(15);
        
        // Configure the Name property
        b.Property(d => d.Name)
            .HasMaxLength(50)
            .IsRequired();

        // Configure the Location property
        b.Property(d => d.Location)
            .HasMaxLength(100)
            .IsRequired();

        // Configure primitive properties
        b.Property(d => d.Length).IsRequired();
        b.Property(d => d.Depth).IsRequired();
        b.Property(d => d.MaxDraft).IsRequired();

        // Configure the Many-to-Many relationship
        // A Dock (d) HasMany AllowedVesselTypes
        // A VesselType HasMany Docks
        b.HasMany(d => d.AllowedVesselTypes)
            .WithMany()
            .UsingEntity(j => j.ToTable("DockAllowedVesselTypes"));
    }
}