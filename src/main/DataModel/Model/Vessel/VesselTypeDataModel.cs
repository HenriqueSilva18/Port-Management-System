namespace DataModel.Model.Vessel;

using Domain.Model.Vessel;
using System.ComponentModel.DataAnnotations;

// Represents the database entity for a VesselType used by Entity Framework.
public class VesselTypeDataModel
{
    // The Primary Key for the table.
    [Key]
    public string Name { get; set; }

    public string Description { get; set; }
    public int Capacity { get; set; }
    public int MaxRows { get; set; }
    public int MaxBays { get; set; }
    public int MaxTier { get; set; }

    // Empty constructor required by Entity Framework.
    public VesselTypeDataModel() {}

    // Constructor to create a DataModel from a Domain entity.
    public VesselTypeDataModel(VesselType vesselType)
    {
        Name = vesselType.Name;
        Description = vesselType.Description;
        Capacity = vesselType.Capacity;
        MaxRows = vesselType.MaxRows;
        MaxBays = vesselType.MaxBays;
        MaxTier = vesselType.MaxTier;
    }
}