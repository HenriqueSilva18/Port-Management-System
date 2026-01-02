namespace Application.Services.Dock;

using Application.DTO.Dock;
using System.Collections.Generic;
using System.Threading.Tasks;

// Defines the contract for the Dock application service.
public interface IDockService
{
    // Gets all Docks.
    Task<IEnumerable<DockDTO>> GetAllAsync();
    
    // Gets a specific Dock by its string ID.
    Task<DockDTO> GetByIdAsync(string idValue);

    // Creates a new Dock based on the DTO.
    Task<DockDTO> CreateDockAsync(DockInputDTO inputDto, List<string> errorMessages);
    
    // Updates an existing Dock.
    Task<DockDTO> UpdateDockAsync(string idValue, DockInputDTO inputDto, List<string> errorMessages);
    
    // Searches for Docks based on optional filter criteria.
    Task<IEnumerable<DockDTO>> SearchAsync(string? nameFilter, string? locationFilter, string? vesselTypeName);

    // Deletes a Dock by its string ID.
    Task<bool> DeleteAsync(string idValue, List<string> errorMessages);
}