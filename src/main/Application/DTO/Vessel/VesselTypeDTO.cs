namespace Application.DTO.Vessel;

using Domain.Model.Vessel;
using System.Collections.Generic;

public class VesselTypeDTO
{
    public string Name { get; set; }
    public string Description { get; set; }
    public int Capacity { get; set; }
    public int MaxRows { get; set; }
    public int MaxBays { get; set; }
    public int MaxTier { get; set; }
    
    public VesselTypeDTO() {
    }
    
    public VesselTypeDTO(string name, string description, int capacity, int maxRows, int maxBays, int maxTier)
    {
        Name = name;
        Description = description;
        Capacity = capacity;
        MaxRows = maxRows;
        MaxBays = maxBays;
        MaxTier = maxTier;
    }
    
    static public VesselTypeDTO ToDTO(VesselType vesselType) {
        
        VesselTypeDTO dto = new VesselTypeDTO(
            vesselType.GetName(),
            vesselType.GetDescription(),
            vesselType.GetCapacity(),
            vesselType.GetMaxRows(),
            vesselType.GetMaxBays(),
            vesselType.GetMaxTier()
        );

        return dto;
    }
    
    static public IEnumerable<VesselTypeDTO> ToDTO(IEnumerable<VesselType> vesselTypes)
    {
        List<VesselTypeDTO> dtos = new List<VesselTypeDTO>();

        foreach( VesselType vesselType in vesselTypes ) {
            VesselTypeDTO dto = ToDTO(vesselType);
            dtos.Add(dto);
        }

        return dtos;
    }
    
    static public VesselType ToDomain(VesselTypeDTO dto) {
        
        VesselType vesselType = new VesselType(
            dto.Name, 
            dto.Description, 
            dto.Capacity, 
            dto.MaxRows, 
            dto.MaxBays, 
            dto.MaxTier
        );

        return vesselType;
    }
    
    static public VesselType UpdateToDomain(VesselType vesselType, VesselTypeDTO dto) {
        
        vesselType.UpdateDescription(dto.Description);
        vesselType.UpdateCapacity(dto.Capacity);
        vesselType.UpdateMaxRows(dto.MaxRows);
        vesselType.UpdateMaxBays(dto.MaxBays);
        vesselType.UpdateMaxTier(dto.MaxTier);

        return vesselType;
    }
}