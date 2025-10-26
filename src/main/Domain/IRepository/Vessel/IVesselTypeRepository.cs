namespace Domain.IRepository.Vessel;

using Domain.Model.Vessel;
using System.Collections.Generic;
using System.Threading.Tasks;

// Interface for the VesselType Repository
public interface IVesselTypeRepository : IGenericRepository<VesselType>
{
    // Gets all vessel types
    Task<IEnumerable<VesselType>> GetAllAsync();

    // Gets a vessel type by its Primary Key (Name)
    Task<VesselType?> GetByNameAsync(string name);
    VesselType? GetByName(string name);

    // Checks if a vessel type with the specified name already exists
    Task<bool> VesselTypeExistsAsync(string name);
    
    // Searches for vessel types, filtering by name and/or description.
    Task<IEnumerable<VesselType>> SearchAsync(string? nameFilter, string? descriptionFilter);
    
    // Adds a new VesselType
    Task<VesselType> Add(VesselType vesselType);

    // Updates an existing VesselType
    Task<VesselType> Update(VesselType vesselType, List<string> errorMessages);
}