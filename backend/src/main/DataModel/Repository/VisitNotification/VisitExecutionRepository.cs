using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using DataModel.Mapper.VisitNotification;
using DataModel.Model.VisitNotification;
using Domain.Factory.VisitNotification;
using Domain.IRepository.VisitNotification;
using Domain.Model.Shared;
using Domain.Model.VisitNotification;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;

namespace DataModel.Repository.VisitNotification
{
    public class VisitExecutionRepository : GenericRepository<VisitExecution>, IVisitExecutionRepository
    {
        private readonly VisitExecutionMapper _mapper;
        private readonly PiraeusPortContext _context;

        public VisitExecutionRepository(
            PiraeusPortContext context,
            IVisitExecutionFactory visitExecutionFactory)
            : base(context!)
        {
            _context = context;
            _mapper = new VisitExecutionMapper(visitExecutionFactory);
        }

        public async Task<VisitExecution> GetByIdAsync(Identifier id)
        {
            var dataModel = await _context.Set<VisitExecutionDataModel>()
                .FirstOrDefaultAsync(e => e.Id == id.Value);

            return dataModel == null ? null : _mapper.ToDomain(dataModel);
        }

        public async Task<IEnumerable<VisitExecution>> GetAllAsync()
        {
            var dataModels = await _context.Set<VisitExecutionDataModel>()
                .ToListAsync();
            return _mapper.ToDomain(dataModels);
        }
        
        public async Task<VisitExecution> Add(VisitExecution execution)
        {
            var dataModel = _mapper.ToDataModel(execution);
            EntityEntry<VisitExecutionDataModel> entry = _context.Set<VisitExecutionDataModel>().Add(dataModel);
            await Task.CompletedTask;
            return _mapper.ToDomain(entry.Entity);
        }

        public async Task<Identifier?> GetLastVisitExecutionIdAsync()
        {
            var lastIdString = await _context.Set<VisitExecutionDataModel>()
                .OrderByDescending(e => e.Id)
                .Select(e => e.Id)
                .FirstOrDefaultAsync();

            if (string.IsNullOrEmpty(lastIdString)) return null;

            if (lastIdString.Length == 10 && lastIdString.StartsWith("VVE"))
            {
                try { return new Identifier(lastIdString); }
                catch (ArgumentException) { return null; }
            }
            else
            {
                return null;
            }
        }

        public async Task<IEnumerable<VisitExecution>> GetByNotificationIdAsync(Identifier notificationId)
        {
            var dataModels = await _context.Set<VisitExecutionDataModel>()
                .Where(e => e.NotificationId == notificationId.Value)
                .ToListAsync();
            return _mapper.ToDomain(dataModels);
        }
    }
}
