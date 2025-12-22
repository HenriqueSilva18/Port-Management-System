using Application.DTO.ComplementaryTaskCategory;
using DataModel.UnitOfWork;
using Domain.Factory.ComplementaryTaskCategory;
using Domain.IRepository.ComplementaryTaskCategory;
using Domain.Model.ComplementaryTaskCategory;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Linq;

using DomainCategory = Domain.Model.ComplementaryTaskCategory.ComplementaryTaskCategory;

namespace Application.Services.ComplementaryTaskCategory
{
    public class ComplementaryTaskCategoryService : IComplementaryTaskCategoryService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IComplementaryTaskCategoryRepository _categoryRepo;
        private readonly IComplementaryTaskCategoryFactory _categoryFactory;

        public ComplementaryTaskCategoryService(
            IUnitOfWork unitOfWork,
            IComplementaryTaskCategoryRepository categoryRepo,
            IComplementaryTaskCategoryFactory categoryFactory)
        {
            _unitOfWork = unitOfWork;
            _categoryRepo = categoryRepo;
            _categoryFactory = categoryFactory;
        }

        public async Task<ComplementaryTaskCategoryDTO> CreateCategoryAsync(CreateComplementaryTaskCategoryDTO dto)
        {
            var lastId = await _categoryRepo.GetLastCategoryIdAsync();
            string newCodeValue = GenerateNextCode(lastId?.Value);
            var code = new TaskCategoryCode(newCodeValue);

            if (await _categoryRepo.ExistsByNameAsync(dto.Name))
                throw new ArgumentException($"A category with name '{dto.Name}' already exists.");

            var category = _categoryFactory.Create(code, dto.Name, dto.Description, dto.DefaultDurationMinutes);
            await _categoryRepo.AddAsync(category);
            await _unitOfWork.CompleteAsync();

            return ComplementaryTaskCategoryDTO.ToDTO(category);
        }

        private string GenerateNextCode(string? lastCode)
        {
            if (string.IsNullOrEmpty(lastCode))
                return "CTC001";

            // Extract the numeric part (last 3 characters)
            var numericPart = lastCode.Substring(3);
            if (int.TryParse(numericPart, out int number))
            {
                return $"CTC{(number + 1):D3}";
            }

            return "CTC001";
        }

        public async Task<ComplementaryTaskCategoryDTO> UpdateCategoryAsync(string code, UpdateComplementaryTaskCategoryDTO dto)
        {
            try
            {
                var codeId = new TaskCategoryCode(code);
                var category = await _categoryRepo.GetByCodeAsync(codeId);

                if (category == null)
                    return null;

                if (category.Name != dto.Name &&
                    await _categoryRepo.ExistsByNameAsync(dto.Name))
                {
                    throw new ArgumentException($"A category with name '{dto.Name}' already exists.");
                }

                var updated = category.Update(dto.Name, dto.Description, dto.DefaultDurationMinutes);
                if (!updated)
                {
                    throw new ArgumentException("Invalid data provided for update.");
                }

                _categoryRepo.Update(category);
                await _unitOfWork.CompleteAsync();

                return ComplementaryTaskCategoryDTO.ToDTO(category);
            }
            catch (ArgumentException ex) when (ex.Message.Contains("Invalid task category code format"))
            {
                return null;
            }
        }

        public async Task<ComplementaryTaskCategoryDTO> GetCategoryByCodeAsync(string code)
        {
            try
            {
                var codeId = new TaskCategoryCode(code);
                var category = await _categoryRepo.GetByCodeAsync(codeId);
                return category != null ? ComplementaryTaskCategoryDTO.ToDTO(category) : null;
            }
            catch (ArgumentException ex) when (ex.Message.Contains("Invalid task category code format"))
            {
                return null;
            }
        }

        public async Task<IEnumerable<ComplementaryTaskCategoryDTO>> GetCategoriesAsync(string? code, string? name)
        {
            IEnumerable<DomainCategory> categories;

            if (string.IsNullOrWhiteSpace(code) && string.IsNullOrWhiteSpace(name))
            {
                categories = await _categoryRepo.GetAllAsync();
            }
            else
            {
                categories = await _categoryRepo.GetFilteredAsync(code, name);
            }

            return categories.Select(ComplementaryTaskCategoryDTO.ToDTO);
        }

        public async Task<bool> DeleteCategoryAsync(string code)
        {
            try
            {
                var codeId = new TaskCategoryCode(code);
                var category = await _categoryRepo.GetByCodeAsync(codeId);

                if (category == null)
                    return false;

                _categoryRepo.Delete(category);
                await _unitOfWork.CompleteAsync();
                return true;
            }
            catch (ArgumentException ex) when (ex.Message.Contains("Invalid task category code format"))
            {
                return false;
            }
        }
    }
}
