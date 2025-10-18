namespace Domain.IRepository.Vessel; 

using Domain.Model.Vessel;
using System.Collections.Generic;
using System.Threading.Tasks;

public interface IVesselRecordRepository : IGenericRepository<VesselRecord>
{
    // Obtém uma lista de todos os VesselRecords.
    Task<IEnumerable<VesselRecord>> GetVesselRecordsAsync();
        
    // Obtém um VesselRecord pelo seu número IMO.
    Task<VesselRecord> GetVesselRecordByImoAsync(IMO imo);
        
    // Adiciona um novo VesselRecord.
    Task<VesselRecord> Add(VesselRecord vesselRecord);
        
    // Atualiza um VesselRecord existente.
    Task<VesselRecord> Update(VesselRecord vesselRecord, List<string> errorMessages);
        
    // Verifica se um VesselRecord existe pelo seu número IMO.
    Task<bool> VesselRecordExists(IMO imo);
}