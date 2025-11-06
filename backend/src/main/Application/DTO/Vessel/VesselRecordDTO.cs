namespace Application.DTO.Vessel;

using Domain.Model.Vessel;
using System.Collections.Generic;

// Data Transfer Object (DTO) for VesselRecord
public class VesselRecordDTO
{

    // Public get/set properties for JSON serialization.
    public string IMO { get; set; }
    public string Name { get; set; }
    public string Owner { get; set; }
    public string VesselTypeName { get; set; }
    
    // Empty constructor.
    public VesselRecordDTO() {
    }
    
    // Constructor with parameters.
    public VesselRecordDTO(string imo, string name, string owner, string vesselTypeName)
    {
        this.IMO = imo;
        this.Name = name;
        this.Owner = owner;
        this.VesselTypeName = vesselTypeName;
    }
    
    // Static helper method to convert a Domain Entity into this DTO.
    static public VesselRecordDTO ToDTO(VesselRecord vesselRecord) {
        
        VesselRecordDTO dto = new VesselRecordDTO(
            vesselRecord.GetIMO().Value,
            vesselRecord.GetName(),
            vesselRecord.GetOwner(),
            vesselRecord.GetVesselType().GetName()
        );

        return dto;
    }
    
    static public IEnumerable<VesselRecordDTO> ToDTO(IEnumerable<VesselRecord> vesselRecords)
    {
        List<VesselRecordDTO> dtos = new List<VesselRecordDTO>();

        foreach( VesselRecord vesselRecord in vesselRecords ) {
            VesselRecordDTO dto = ToDTO(vesselRecord);
            dtos.Add(dto);
        }

        return dtos;
    }
    
    static public VesselRecord ToDomain(VesselRecordDTO dto, IVesselType vesselType) {
        
        VesselRecord vesselRecord = new VesselRecord(
            dto.IMO, 
            dto.Name, 
            dto.Owner, 
            vesselType
        );

        return vesselRecord;
    }
    
    static public VesselRecord UpdateToDomain(VesselRecord vesselRecord, VesselRecordDTO dto, IVesselType vesselType) {
        
        vesselRecord.UpdateName(dto.Name);
        vesselRecord.UpdateOwner(dto.Owner);
        vesselRecord.UpdateVesselType(vesselType);
        
        return vesselRecord;
    }
}