namespace Application.DTO.Vessel;

// Data Transfer Object (DTO) specifically for the VesselType update operation.
public class UpdateVesselTypeDTO
{
    // Gets or sets the vessel type's description.
    public string Description { get; set; }
    
    // Gets or sets the vessel type's capacity (in TEU).
    public int Capacity { get; set; }
    
    // Gets or sets the maximum number of rows.
    public int MaxRows { get; set; }
    
    // Gets or sets the maximum number of bays.
    public int MaxBays { get; set; }
    
    // Gets or sets the maximum number of tiers.
    public int MaxTier { get; set; }
}