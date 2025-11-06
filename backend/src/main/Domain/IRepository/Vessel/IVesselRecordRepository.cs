namespace Domain.IRepository.Vessel; 

using Domain.Model.Vessel;
using System.Collections.Generic;
using System.Threading.Tasks;

// Interface for the VesselRecord Repository
public interface IVesselRecordRepository : IGenericRepository<VesselRecord>
{
    // Gets all vessel records
    Task<IEnumerable<VesselRecord>> GetVesselRecordsAsync();
        
    // Gets a vessel type by its Primary Key (IMO)
    Task<VesselRecord> GetVesselRecordByImoAsync(IMO imo);
        
    // Adds a new VesselRecord
    Task<VesselRecord> Add(VesselRecord vesselRecord);
        
    // Updates an existing VesselType
    Task<VesselRecord> Update(VesselRecord vesselRecord, List<string> errorMessages);
        
    // Verifies if vessel record already exists using ist IMO number
    Task<bool> VesselRecordExists(IMO imo);
    
    // Searches Vessel Records by IMO number
    Task<IEnumerable<VesselRecord>> SearchVesselRecordsByIMO(string? imo);
    
    // Searches Vessel Records by name
    Task<IEnumerable<VesselRecord>> SearchVesselRecordsByName(string? name);
    
    // Searches Vessel Records by operator
    Task<IEnumerable<VesselRecord>> SearchVesselRecordsByOperator(string? op);
}