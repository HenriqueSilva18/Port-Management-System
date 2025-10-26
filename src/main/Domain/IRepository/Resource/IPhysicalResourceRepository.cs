using System.Collections.Generic;
using System.Threading.Tasks;
using Domain.Model.Resource;
using Domain.Model.Shared;

namespace Domain.IRepository.Resource
{
    public interface IPhysicalResourceRepository
    {
        Task<bool> ExistsByCodeAsync(Identifier code);
        Task<PhysicalResource?> GetByCodeAsync(Identifier code);
        Task AddAsync(PhysicalResource resource);
        void Update(PhysicalResource resource);
        Task<IReadOnlyCollection<PhysicalResource>> SearchAsync(
            string? code, string? description, ResourceType? type, ResourceStatus? status);
        Task<Identifier?> GetLastResourceIdAsync();
    }
}