using Application.DTO.ComplementaryTaskCategory;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace Application.Services.ComplementaryTaskCategory
{
    public interface IComplementaryTaskCategoryService
    {
        Task<ComplementaryTaskCategoryDTO> CreateCategoryAsync(CreateComplementaryTaskCategoryDTO dto);
        Task<ComplementaryTaskCategoryDTO> UpdateCategoryAsync(string code, UpdateComplementaryTaskCategoryDTO dto);
        Task<ComplementaryTaskCategoryDTO> GetCategoryByCodeAsync(string code);
        Task<IEnumerable<ComplementaryTaskCategoryDTO>> GetCategoriesAsync(string? code, string? name);
        Task<bool> DeleteCategoryAsync(string code);
    }
}
