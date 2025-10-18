using Application.DTO;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace Application.Services.StorageArea
{
    public interface IStorageAreaService
    {
        Task<StorageAreaDTO> CreateStorageAreaAsync(StorageAreaDTO storageAreaDTO);
        Task<IEnumerable<StorageAreaDTO>> GetAllStorageAreasAsync();
        Task<StorageAreaDTO> GetStorageAreaByIdAsync(long id);
        Task<StorageAreaDTO> UpdateStorageAreaAsync(long id, StorageAreaDTO storageAreaDTO);
    }
}