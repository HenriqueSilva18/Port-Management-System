namespace Application.DTO.Vessel;

using Domain.Model.Vessel; 

// Data Transfer Object (DTO) for VesselType
public class VesselTypeDTO
{
    // Public get/set properties for JSON serialization.
    public string Name { get; set; }
    public string Description { get; set; }
    public int Capacity { get; set; }
    public int MaxRows { get; set; }
    public int MaxBays { get; set; }
    public int MaxTier { get; set; }

    // Empty constructor.
    public VesselTypeDTO() {}

    // Constructor with parameters.
    public VesselTypeDTO(string name, string description, int capacity, int maxRows, int maxBays, int maxTier)
    {
        Name = name;
        Description = description;
        Capacity = capacity;
        MaxRows = maxRows;
        MaxBays = maxBays;
        MaxTier = maxTier;
    }

    // Static helper method to convert a Domain Entity into this DTO.
    public static VesselTypeDTO ToDTO(VesselType vesselType)
    {
        return new VesselTypeDTO(
            vesselType.Name,
            vesselType.Description,
            vesselType.Capacity,
            vesselType.MaxRows,
            vesselType.MaxBays,
            vesselType.MaxTier
        );
    }

    // Static helper method to convert a list of Domain Entities into a list of DTOs.
    public static IEnumerable<VesselTypeDTO> ToDTO(IEnumerable<VesselType> vesselTypes)
    {
        var dtos = new List<VesselTypeDTO>();
        foreach (var vesselType in vesselTypes)
        {
            dtos.Add(ToDTO(vesselType));
        }
        return dtos;
    }
}