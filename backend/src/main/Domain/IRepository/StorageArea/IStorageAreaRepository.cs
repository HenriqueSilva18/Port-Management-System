using Domain.Model.Shared;
using Domain.Model.StorageArea;

namespace Domain.IRepository.StorageArea
{
    public interface IStorageAreaRepository : IGenericRepository<Domain.Model.StorageArea.StorageArea>
    {
        
        Task<Identifier?> GetLastStorageAreaIdAsync();
        
    }
}