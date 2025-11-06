namespace Application.Services.Vessel;

using Application.DTO.Vessel;
using System.Collections.Generic;
using System.Threading.Tasks;

// Defines the contract for the VesselRecord application service.
public interface IVesselRecordService
{
    // Gets all vessel records.
    Task<IEnumerable<VesselRecordDTO>> GetAllAsync();

    // Gets a vessel record by IMO value.
    Task<VesselRecordDTO> GetByImoAsync(string imoValue);

    // Creates a new vessel record.
    Task<VesselRecordDTO> CreateVesselRecordAsync(VesselRecordDTO dto, List<string> errorMessages);

    // Updates an existing vessel record.
    Task<VesselRecordDTO> UpdateVesselRecordAsync(string imoValue, VesselRecordDTO dto, List<string> errorMessages);
    
    // Searches vessel record by IMO value.
    Task<IEnumerable<VesselRecordDTO>> SearchVesselRecordsByIMO(string? imo);
    
    // Searches vessel record by name.
    Task<IEnumerable<VesselRecordDTO>> SearchVesselRecordsByName(string? name);
    
    // Searches vessel record by operator.
    Task<IEnumerable<VesselRecordDTO>> SearchVesselRecordsByOperator(string? op);
}