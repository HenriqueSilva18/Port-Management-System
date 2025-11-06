namespace Domain.IRepository.CargoManifest
{
    using Domain.Model.CargoManifest;
    using Domain.Model.Shared;
    using System.Collections.Generic;
    using System.Threading.Tasks;
    
    // Interface for the ManifestEntry repository.
    public interface IManifestEntryRepository : IGenericRepository<ManifestEntry>
    {
        // Finds a ManifestEntry by its unique Identifier (PK).
        Task<ManifestEntry> GetByIdAsync(Identifier id);
        
        // Finds all ManifestEntries associated with a specific parent Manifest (FK).
        Task<IEnumerable<ManifestEntry>> GetByManifestIdAsync(Identifier manifestId);
        
        // Adds a new ManifestEntry to the repository.
        Task<ManifestEntry> Add(ManifestEntry entry);
        
        // Updates an existing ManifestEntry.
        Task<ManifestEntry> Update(ManifestEntry entry, List<string> errorMessages);
        
        // Checks if a ManifestEntry with the given Id exists.
        Task<bool> ManifestEntryExistsAsync(Identifier id);
        
        // Finds the last (highest) ManifestEntry ID from the persistence.
        Task<Identifier> GetLastManifestEntryIdAsync();
    }
}