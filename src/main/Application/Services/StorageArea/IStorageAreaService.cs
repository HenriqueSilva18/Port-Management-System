using Application.DTO.StorageArea;

namespace Application.Services.StorageArea
{
    
    public interface IStorageAreaService
    {
        Task<StorageAreaDTO> CreateStorageAreaAsync(StorageAreaDTO dto);
        Task<IEnumerable<StorageAreaDTO>> GetAllStorageAreasAsync();
        Task<StorageAreaDTO> GetStorageAreaByIdAsync(string id);
        Task<StorageAreaDTO> UpdateStorageAreaAsync(string id, StorageAreaDTO dto);
        Task<bool> DeleteStorageAreaAsync(string id);
        Task<StorageAreaDTO> UpdateOccupancyAsync(string id, int newOccupancy);
        Task<StorageAreaDTO> AddServedDockAsync(string storageAreaId, string dockId);
        Task<StorageAreaDTO> RemoveServedDockAsync(string storageAreaId, string dockId);
        Task<StorageAreaDTO> SetDockDistanceAsync(string storageAreaId, string dockId, double distance);
    }
}