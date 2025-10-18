namespace Domain.IRepository.Vessel; 

using Domain.Model.Vessel;
using System.Collections.Generic;
using System.Threading.Tasks;

public interface IVesselTypeRepository : IGenericRepository<VesselType>
{
    // Obtém uma lista de todos os VesselTypes.
    Task<IEnumerable<VesselType>> GetVesselTypesAsync();
    
    // Obtém um VesselType pelo seu name.
    Task<VesselType> GetVesselTypeByNameAsync(string name);
    
    // Adiciona um novo VesselType.
    Task<VesselType> Add(VesselType vesselType);
    
    // Atualiza um VesselType existente.
    Task<VesselType> Update(VesselType vesselType, List<string> errorMessages);
    
    // Verifica se um VesselType existe pelo seu nome.
    Task<bool> VesselTypeExists(string name);
}