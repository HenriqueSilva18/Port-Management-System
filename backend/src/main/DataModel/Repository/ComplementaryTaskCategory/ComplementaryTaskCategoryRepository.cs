using DataModel.Mapper.ComplementaryTaskCategory;
using Domain.IRepository.ComplementaryTaskCategory;
using Domain.Model.ComplementaryTaskCategory;
using Microsoft.EntityFrameworkCore;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

using DomainCategory = Domain.Model.ComplementaryTaskCategory.ComplementaryTaskCategory;

namespace DataModel.Repository.ComplementaryTaskCategory
{
    public class ComplementaryTaskCategoryRepository : IComplementaryTaskCategoryRepository
    {
        private readonly PiraeusPortContext _context;

        public ComplementaryTaskCategoryRepository(PiraeusPortContext context)
        {
            _context = context;
        }

        public async Task AddAsync(DomainCategory category)
        {
            var dataModel = ComplementaryTaskCategoryMapper.ToDataModel(category);
            await _context.ComplementaryTaskCategories.AddAsync(dataModel);
        }

        public async Task<bool> ExistsByCodeAsync(TaskCategoryCode code)
        {
            return await _context.ComplementaryTaskCategories.AnyAsync(c => c.Code == code.Value);
        }

        public async Task<bool> ExistsByNameAsync(string name)
        {
            return await _context.ComplementaryTaskCategories.AnyAsync(c => c.Name == name);
        }

        public async Task<DomainCategory?> GetByCodeAsync(TaskCategoryCode code)
        {
            var dataModel = await _context.ComplementaryTaskCategories.FindAsync(code.Value);
            if (dataModel == null) return null;
            return ComplementaryTaskCategoryMapper.ToDomain(dataModel);
        }

        public async Task<IEnumerable<DomainCategory>> GetFilteredAsync(string? code, string? name)
        {
            var query = _context.ComplementaryTaskCategories.AsQueryable();

            if (!string.IsNullOrWhiteSpace(code))
            {
                query = query.Where(c => c.Code.Contains(code));
            }

            if (!string.IsNullOrWhiteSpace(name))
            {
                query = query.Where(c => c.Name.Contains(name));
            }

            var dataModels = await query.ToListAsync();
            return ComplementaryTaskCategoryMapper.ToDomainList(dataModels);
        }

        public void Update(DomainCategory category)
        {
            var tracked = _context.ComplementaryTaskCategories
                .FirstOrDefault(c => c.Code == category.Code.Value);

            if (tracked == null)
            {
                var dataModel = ComplementaryTaskCategoryMapper.ToDataModel(category);
                _context.ComplementaryTaskCategories.Update(dataModel);
            }
            else
            {
                tracked.Name = category.Name;
                tracked.Description = category.Description;
                tracked.DefaultDurationMinutes = category.DefaultDurationMinutes;
            }
        }

        public void Delete(DomainCategory category)
        {
            var tracked = _context.ComplementaryTaskCategories
                .Local.FirstOrDefault(c => c.Code == category.Code.Value);

            if (tracked != null)
            {
                _context.ComplementaryTaskCategories.Remove(tracked);
            }
            else
            {
                var dataModel = _context.ComplementaryTaskCategories
                    .FirstOrDefault(c => c.Code == category.Code.Value);

                if (dataModel != null)
                    _context.ComplementaryTaskCategories.Remove(dataModel);
            }
        }

        public async Task<IEnumerable<DomainCategory>> GetAllAsync()
        {
            var dataModels = await _context.ComplementaryTaskCategories.ToListAsync();
            return ComplementaryTaskCategoryMapper.ToDomainList(dataModels);
        }

        public async Task<TaskCategoryCode?> GetLastCategoryIdAsync()
        {
            var lastIdString = await _context.ComplementaryTaskCategories
                .OrderByDescending(c => c.Code)
                .Select(c => c.Code)
                .FirstOrDefaultAsync();

            if (lastIdString == null)
            {
                return null;
            }

            return new TaskCategoryCode(lastIdString);
        }
    }
}
