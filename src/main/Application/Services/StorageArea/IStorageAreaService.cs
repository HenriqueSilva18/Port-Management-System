using Application.DTO.StorageArea;

namespace Application.Services.StorageArea
{
    
    public interface IStorageAreaService
    {
        Task<StorageAreaDTO> CreateStorageAreaAsync(StorageAreaDTO dto);
        Task<IEnumerable<StorageAreaDTO>> GetAllStorageAreasAsync();
        Task<StorageAreaDTO> GetStorageAreaByIdAsync(long id);
        Task<StorageAreaDTO> UpdateStorageAreaAsync(long id, StorageAreaDTO dto);
        Task<bool> DeleteStorageAreaAsync(long id);
        Task<StorageAreaDTO> UpdateOccupancyAsync(long id, int newOccupancy);
        Task<StorageAreaDTO> AddServedDockAsync(long storageAreaId, long dockId);
        Task<StorageAreaDTO> RemoveServedDockAsync(long storageAreaId, long dockId);
        Task<StorageAreaDTO> SetDockDistanceAsync(long storageAreaId, long dockId, double distance);
    }
}