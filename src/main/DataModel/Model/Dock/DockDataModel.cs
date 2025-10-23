namespace DataModel.Model.Dock;

using System.ComponentModel.DataAnnotations;
using System.Collections.Generic;
using System.Linq;
using Domain.Model.Dock;
using Domain.Model.Vessel;
using DataModel.Model.Vessel;

// Represents the database entity for a Dock, used by Entity Framework.
public class DockDataModel
{
    // The Primary Key
    [Key]
    public string Id { get; set; } 
    
    public string Location { get; set; }
    public string Name { get; set; }
    public double Length { get; set; }
    public double Depth { get; set; }
    public double MaxDraft { get; set; }
    public ICollection<VesselTypeDataModel> AllowedVesselTypes { get; set; }
    
    // Public empty constructor, required by Entity Framework.
    public DockDataModel() {}

    // Constructor to convert the Domain entity to the DataModel.
    public DockDataModel(Dock dock)
    {
        // Extracts primitive values from the domain entity
        Id = dock.Id.Value; 
        Location = dock.Location.Value; 
        Name = dock.Name;
        Length = dock.Length;
        Depth = dock.Depth;
        MaxDraft = dock.MaxDraft;
        AllowedVesselTypes = new List<VesselTypeDataModel>();
    }
}