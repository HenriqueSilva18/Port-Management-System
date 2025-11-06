using System.Collections.Generic;
using System.Threading.Tasks;
using Application.DTO.Resource;

namespace Application.Services.Resource
{
    public interface IPhysicalResourceService
    {
        Task<PhysicalResourceDTO> CreateAsync(NewPhysicalResourceDTO dto);
        Task<PhysicalResourceDTO?> GetByCodeAsync(string code);
        Task<IReadOnlyCollection<PhysicalResourceDTO>> SearchAsync(
            string? code, string? description, string? type, string? status);
        Task<PhysicalResourceDTO> UpdateAsync(string code, UpdatePhysicalResourceDTO dto);
        Task<bool> ChangeStatusAsync(string code, string newStatus, string? reason);
        Task<IReadOnlyCollection<ResourceStatusHistoryDTO>> GetStatusHistoryAsync(string code);
    }
}