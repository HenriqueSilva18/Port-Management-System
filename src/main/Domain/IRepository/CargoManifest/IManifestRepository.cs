namespace Domain.IRepository.CargoManifest
{
    using Domain.Model.CargoManifest;
    using Domain.Model.Shared;
    using System.Collections.Generic;
    using System.Threading.Tasks;
    
    // Interface for the Manifest repository, extending the generic repository.
    public interface IManifestRepository : IGenericRepository<Manifest>
    {
        // Gets a list of all Manifests.
        Task<IEnumerable<Manifest>> GetAllAsync();
        
        // Finds a Manifest by its unique Identifier (PK).
        Task<Manifest> GetByIdAsync(Identifier id);
        
        // Finds all Manifests associated with a specific NotificationId (FK).
        Task<IEnumerable<Manifest>> GetByNotificationIdAsync(Identifier notificationId);
        
        // Adds a new Manifest aggregate to the repository.
        Task<Manifest> Add(Manifest manifest);
        
        // Updates an existing Manifest aggregate.
        Task<Manifest> Update(Manifest manifest, List<string> errorMessages);
        
        // Checks if a Manifest with the given Id exists.
        Task<bool> ManifestExistsAsync(Identifier id);
        
        // Finds the last (highest) Manifest ID from the persistence.
        Task<Identifier> GetLastManifestIdAsync();
    }
}