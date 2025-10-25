namespace Application.DTO.Dock;

using Domain.Model.Dock;
using Domain.Model.Vessel;
using System.Collections.Generic;
using System.Linq;

// Data Transfer Object (DTO) for the Dock entity.
public class DockDTO
{
    // Public get/set properties for JSON serialization.
    public string? Id { get; set; }
    public string Location { get; set; }
    public string Name { get; set; }
    public double Length { get; set; }
    public double Depth { get; set; }
    public double MaxDraft { get; set; }
    
    // The list of names (PKs) of the allowed vessel types.
    public ICollection<string> AllowedVesselTypeNames { get; set; }
    
    // Empty constructor for serialization.
    public DockDTO() 
    {
        AllowedVesselTypeNames = new List<string>();
    }
    
    // Full constructor.
    public DockDTO(string id, string location, string name, double length, double depth, double maxDraft, ICollection<string> allowedVesselTypeNames)
    {
        this.Id = id;
        this.Location = location;
        this.Name = name;
        this.Length = length;
        this.Depth = depth;
        this.MaxDraft = maxDraft;
        this.AllowedVesselTypeNames = allowedVesselTypeNames;
    }
    
    // --- Static Mappers ---

    // Converts a Dock (domain entity) into a DockDTO.
    static public DockDTO ToDTO(Dock dock) 
    {
        // 1. Convert the collection of IVesselType entities
        // into a list of strings (their names/PKs).
        ICollection<string> vesselTypeNames = dock.GetAllowedVesselTypes()
            .Select(vt => vt.GetName())
            .ToList();
        
        // 2. Create the DTO
        DockDTO dto = new DockDTO(
            dock.GetId().Value,
            dock.GetLocation().Value,
            dock.GetName(),
            dock.GetLength(),
            dock.GetDepth(),
            dock.GetMaxDraft(),
            vesselTypeNames
        );

        return dto;
    }
    
    // Converts a list of Dock domain entities to a list of DockDTOs.
    static public IEnumerable<DockDTO> ToDTO(IEnumerable<Dock> docks)
    {
        return docks.Select(ToDTO).ToList();
    }
}