using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Domain.Model.ComplementaryTask;

namespace Domain.IRepository.ComplementaryTask
{
    public interface IComplementaryTaskRepository : IGenericRepository<Model.ComplementaryTask.ComplementaryTask>
    {
        Task<IEnumerable<Model.ComplementaryTask.ComplementaryTask>> GetByVisitAsync(string visitExecutionId);
        Task<IEnumerable<Model.ComplementaryTask.ComplementaryTask>> GetActiveImpactTasksAsync();
        Task<IEnumerable<ComplementaryTaskCategory>> GetAllCategoriesAsync();
        Task<ComplementaryTaskCategory> GetCategoryByIdAsync(Guid id);
        Task AddCategoryAsync(ComplementaryTaskCategory category);

        // Custom methods masking GenericRepository defaults or adding async support for Domain entities
        Task AddAsync(Model.ComplementaryTask.ComplementaryTask entity);
        Task<Model.ComplementaryTask.ComplementaryTask?> GetByIdAsync(Guid id);
        void Update(Model.ComplementaryTask.ComplementaryTask entity);
    }
}
