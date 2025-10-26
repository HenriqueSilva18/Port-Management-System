using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using DataModel.Mapper.Resource;
using DataModel.Model.Resource;
using Domain.IRepository.Resource;
using Domain.Model.Resource;
using Domain.Model.Shared;
using Microsoft.EntityFrameworkCore;

namespace DataModel.Repository.Resource
{
    public class ResourceStatusHistoryRepository : IResourceStatusHistoryRepository
    {
        private readonly PiraeusPortContext _context;

        public ResourceStatusHistoryRepository(PiraeusPortContext context) => _context = context;

        public async Task<IReadOnlyCollection<ResourceStatusHistory>> GetByResourceCodeAsync(Identifier resourceCode)
        {
            var dataModels = await _context.Set<ResourceStatusHistoryDataModel>()
                .Where(h => h.ResourceCode == resourceCode.Value)
                .OrderByDescending(h => h.ChangedAt)
                .ToListAsync();

            return dataModels.Select(ResourceStatusHistoryMapper.ToDomain).ToList();
        }

        public async Task<ResourceStatusHistory?> GetByIdAsync(Identifier id)
        {
            var dm = await _context.Set<ResourceStatusHistoryDataModel>()
                .FirstOrDefaultAsync(h => h.Id == id.Value);

            return dm is null ? null : ResourceStatusHistoryMapper.ToDomain(dm);
        }

        public async Task AddAsync(ResourceStatusHistory history)
        {
            var dm = ResourceStatusHistoryMapper.ToDataModel(history);
            await _context.Set<ResourceStatusHistoryDataModel>().AddAsync(dm);
        }

        public async Task<Identifier?> GetLastHistoryIdAsync()
        {
            var lastId = await _context.Set<ResourceStatusHistoryDataModel>()
                .OrderByDescending(h => h.Id)
                .Select(h => h.Id)
                .FirstOrDefaultAsync();

            return lastId == null ? null : new Identifier(lastId);
        }
    }
}