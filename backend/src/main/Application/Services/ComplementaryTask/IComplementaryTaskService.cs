using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Application.DTO.ComplementaryTask;

namespace Application.Services.ComplementaryTask
{
    public interface IComplementaryTaskService
    {
        Task<ComplementaryTaskDTO> CreateTaskAsync(CreateTaskDTO dto);
        Task<List<ComplementaryTaskDTO>> GetTasksByVisitAsync(string visitExecutionId);
        Task<List<CategoryDTO>> GetAllCategoriesAsync();
        Task<ComplementaryTaskDTO> UpdateTaskAsync(Guid id, UpdateTaskDTO dto);
    }
}
