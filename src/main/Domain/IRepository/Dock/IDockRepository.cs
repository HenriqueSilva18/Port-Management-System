namespace Domain.IRepository.Dock; 

using Domain.Model.Dock;
using Domain.Model.Shared;
using System.Collections.Generic;
using System.Threading.Tasks;

// Interface for the Dock Repository
public interface IDockRepository : IGenericRepository<Dock>
{
    // Gets a list of all Docks.
    Task<IEnumerable<Dock>> GetAllAsync();
        
    // Gets a Dock by its unique Identifier.
    Task<Dock> GetByIdAsync(Identifier id);

    // Gets the last created Dock Id value
    Task<string> GetLastDockIdValueAsync();
        
    // Adds a new Dock.
    Task<Dock> Add(Dock dock);
        
    // Updates an existing Dock.
    Task<Dock> Update(Dock dock, List<string> errorMessages);
        
    // Checks if a Dock exists by its Identifier.
    Task<bool> DockExistsAsync(Identifier id);
    
    // Searches for Docks based on optional filter criteria.
    Task<IEnumerable<Dock>> SearchAsync(string? nameFilter, string? locationFilter, string? vesselTypeName);
}