namespace Application.Services.CargoManifest
{
    using Application.DTO.CargoManifest;
    using Domain.Model.CargoManifest;
    using System.Collections.Generic;
    using System.Threading.Tasks;
    
    // Interface for the Manifest application service.
    public interface IManifestService
    {
        // Gets all Manifests.
        Task<IEnumerable<ManifestDTO>> GetAllAsync();
        
        // Gets a specific Manifest by its string ID.
        Task<ManifestDTO> GetByIdAsync(string manifestId);
        
        // Gets all Manifests related to a specific Notification ID.
        Task<IEnumerable<ManifestDTO>> GetByNotificationIdAsync(string notificationId);
        
        // Adds a new Manifest aggregate root.
        Task<ManifestDTO> AddManifestAsync(ManifestInputDTO manifestDTO, List<string> errorMessages);
        
        // Adds a new ManifestEntry (like a container) to an existing Manifest.
        Task<ManifestDTO> AddEntryToManifestAsync(string manifestId, ManifestEntryInputDTO entryDTO, List<string> errorMessages);
    }
}