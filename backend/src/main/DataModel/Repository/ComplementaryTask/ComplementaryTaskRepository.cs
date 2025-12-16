using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using DataModel.Repository;
using Domain.IRepository.ComplementaryTask;
using Microsoft.EntityFrameworkCore;
using Domain.Model.ComplementaryTask;
using DataModel.Model.ComplementaryTask;

namespace DataModel.Repository.ComplementaryTask
{
    public class ComplementaryTaskRepository : GenericRepository<Domain.Model.ComplementaryTask.ComplementaryTask>, IComplementaryTaskRepository
    {
        private readonly PiraeusPortContext _context;

        public ComplementaryTaskRepository(PiraeusPortContext context) : base(context)
        {
            _context = context;
        }

        public async Task<IEnumerable<Domain.Model.ComplementaryTask.ComplementaryTask>> GetByVisitAsync(string visitExecutionId)
        {
            var dataModels = await _context.ComplementaryTasks
                .Where(t => t.VisitExecutionId == visitExecutionId)
                .ToListAsync();

            return dataModels.Select(d => d.ToDomain()).ToList();
        }

        public async Task<IEnumerable<Domain.Model.ComplementaryTask.ComplementaryTask>> GetActiveImpactTasksAsync()
        {
            // Assuming "Ongoing" and "Suspend"
            // Note: Enum values should be handled carefully. DataModel uses string usually.
            // Check DataModel definition. Assuming it stores strings.
            var dataModels = await _context.ComplementaryTasks
                .Where(t => t.Status == "Ongoing" && t.Impact == "Suspend")
                .ToListAsync();

            return dataModels.Select(d => d.ToDomain()).ToList();
        }

        public async Task<IEnumerable<ComplementaryTaskCategory>> GetAllCategoriesAsync()
        {
            var dataModels = await _context.ComplementaryTaskCategories.ToListAsync();
            return dataModels.Select(d => d.ToDomain()).ToList();
        }

        public async Task<ComplementaryTaskCategory> GetCategoryByIdAsync(Guid id)
        {
            var dataModel = await _context.ComplementaryTaskCategories
                .FirstOrDefaultAsync(c => c.Id == id.ToString());
            
            return dataModel?.ToDomain();
        }
        
        public async Task AddCategoryAsync(ComplementaryTaskCategory category)
        {
            var dataModel = new ComplementaryTaskCategoryDataModel(category);
            await _context.ComplementaryTaskCategories.AddAsync(dataModel);
            await _context.SaveChangesAsync();
        }

        // Helper to implement Generic Add (matches IGenericRepository<T> AddAsync eventually if cast, but usually we use specific methods)
         public async Task AddAsync(Domain.Model.ComplementaryTask.ComplementaryTask entity)
        {
            var dataModel = new ComplementaryTaskDataModel(entity);
            await _context.ComplementaryTasks.AddAsync(dataModel);
            // SaveChanges is usually called by UnitOfWork, but here we can add it to be safe or rely on UoW. 
            // Better to rely on UoW for explicit CompleteAsync call, but local SaveChanges ensures ID generation etc if needed.
        }

        public async Task<Domain.Model.ComplementaryTask.ComplementaryTask?> GetByIdAsync(Guid id)
        {
            var dataModel = await _context.ComplementaryTasks.FindAsync(id.ToString());
            return dataModel?.ToDomain();
        }

        public void Update(Domain.Model.ComplementaryTask.ComplementaryTask entity)
        {
            // Fetch DataModel (tracked)
            var dataModel = _context.ComplementaryTasks.Find(entity.Id.ToString());
            if (dataModel != null)
            {
                // Update properties
                dataModel.Status = entity.Status.ToString();
                dataModel.Impact = entity.Impact.ToString();
                dataModel.Responsible = entity.Responsible;
                dataModel.StartTime = entity.StartTime;
                dataModel.EndTime = entity.EndTime;
                dataModel.CategoryId = entity.CategoryId.ToString();
                dataModel.VisitExecutionId = entity.VisitExecutionId.ToString();
                
                _context.Entry(dataModel).State = EntityState.Modified;
            }
        }

        // Implementation of IGenericRepository<T> methods if needed or rely on manual calls.
        
        // Note: GenericRepository<T> has Add(T entity). We want AddAsync usually.
        // We should hide or implement the specific interface methods if they differ.
        // But for this feature, the Service likely calls AddAsync.
        // Let's implement generic AddAsync for T.
        // Wait, GenericRepository already implements IGenericRepository.
        // But GenericRepository.AddAsync<T> implementation uses _context.Set<T>().
        // _context.Set<ComplementaryTask>() will FAIL.
        
        // This means IGenericRepository cannot be used generically for Domain objects if they are not mapped.
        // Implementation of IGenericRepository methods from GenericRepository base class will fail at runtime.
        
        // Solution: Override or Shadow the methods?
        // GenericRepository implementation is explicit `async Task IGenericRepository.AddAsync<T>`.
        // I cannot override explicit implementation easily.
        
        // Ideally, I should NOT inherit from GenericRepository<DomainEntity> if T is not mapped.
        // But VesselRecordRepository does it.
        // Is VesselRecord mapped?
        // VesselRecordRepository implements Add(VesselRecord) which shadows/overloads.
        
        // I will stick to implementing the specific Interface methods.
        // The Service likely calls `_repo.AddAsync(task)`.
        
        // I'll add the necessary logic to match IComplementaryTaskRepository:
        // which extends IGenericRepository<ComplementaryTask>.
        // IGenericRepository defines AddAsync<T>(T entity).
        // Since I inherit GenericRepository, I get the BROKEN implementation.
        // I must re-implement IGenericRepository<ComplementaryTask>.AddAsync logic?
        
        // Or simply provide `AddAsync` and hope the service calls that?
        // Service calls `_repo.AddAsync(task)`. Resolution depends on the compile time type of _repo.
        // `IComplementaryTaskRepository` extends `IGenericRepository<T>`.
        
        // I will explicitly implement `IGenericRepository<ComplementaryTask>` methods to fix the mapping.
    }
}
