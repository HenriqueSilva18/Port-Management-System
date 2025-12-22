namespace Domain.IRepository.ComplementaryTaskCategory
{
    using Domain.Model.ComplementaryTaskCategory;
    using System.Collections.Generic;
    using System.Threading.Tasks;

    public interface IComplementaryTaskCategoryRepository
    {
        Task<Model.ComplementaryTaskCategory.ComplementaryTaskCategory> GetByCodeAsync(TaskCategoryCode code);
        
        Task AddAsync(Model.ComplementaryTaskCategory.ComplementaryTaskCategory category);

        void Update(Model.ComplementaryTaskCategory.ComplementaryTaskCategory category);

        void Delete(Model.ComplementaryTaskCategory.ComplementaryTaskCategory category);

        Task<IEnumerable<Model.ComplementaryTaskCategory.ComplementaryTaskCategory>> GetAllAsync();
        
        Task<IEnumerable<Model.ComplementaryTaskCategory.ComplementaryTaskCategory>> GetFilteredAsync(string? code, string? name);

        Task<bool> ExistsByCodeAsync(TaskCategoryCode code);

        Task<bool> ExistsByNameAsync(string name);

        Task<TaskCategoryCode?> GetLastCategoryIdAsync();
    }
}
