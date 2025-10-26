using System.Collections.Generic;
using System.Threading.Tasks;
using Domain.Model.Resource;
using Domain.Model.Shared;

namespace Domain.IRepository.Resource
{
    public interface IResourceStatusHistoryRepository
    {
        Task<IReadOnlyCollection<ResourceStatusHistory>> GetByResourceCodeAsync(Identifier resourceCode);
        Task<ResourceStatusHistory?> GetByIdAsync(Identifier id);
        Task AddAsync(ResourceStatusHistory history);
        Task<Identifier?> GetLastHistoryIdAsync();
    }
}