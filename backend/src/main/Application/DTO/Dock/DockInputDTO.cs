using System.Collections.Generic;

namespace Application.DTO.Dock;

// Data Transfer Object (DTO) for the Dock update operation.
public class DockInputDTO
{
    // Public get/set properties for JSON serialization.
    public string Location { get; set; }
    public string Name { get; set; }
    public double Length { get; set; }
    public double Depth { get; set; }
    public double MaxDraft { get; set; }
    
    // The list of names (PKs) of the allowed vessel types.
    public ICollection<string> AllowedVesselTypeNames { get; set; }

    // Empty constructor for serialization.
    public DockInputDTO() 
    {
        AllowedVesselTypeNames = new List<string>();
    }
}