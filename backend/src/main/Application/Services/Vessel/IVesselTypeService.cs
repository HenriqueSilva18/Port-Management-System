namespace Application.Services.Vessel;

using Application.DTO.Vessel;
using System.Collections.Generic;
using System.Threading.Tasks;

// Defines the contract for the VesselType application service.
public interface IVesselTypeService
{
    // Gets all vessel types.
    Task<IEnumerable<VesselTypeDTO>> GetAllAsync();

    // Gets a single vessel type by its name (PK).
    Task<VesselTypeDTO?> GetByNameAsync(string name);

    // Creates a new vessel type.
    Task<VesselTypeDTO> CreateVesselTypeAsync(VesselTypeDTO vesselTypeDTO, List<string> errorMessages);

    // Updates an existing vessel type.
    Task<VesselTypeDTO> UpdateVesselTypeAsync(string name, UpdateVesselTypeDTO updateVesselTypeDTO, List<string> errorMessages);
    
    // Searches for vessel types based on filters.
    Task<IEnumerable<VesselTypeDTO>> SearchAsync(string? nameFilter, string? descriptionFilter);
}