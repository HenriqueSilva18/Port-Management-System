using DataModel.Mapper.StorageArea;
using DataModel.Model;
using DataModel.Repository;
using Domain.IRepository.StorageArea;
using Domain.Model.StorageArea;
using Microsoft.EntityFrameworkCore;
using System.Linq.Expressions;

namespace DataModel.Repository.StorageArea
{
    public class StorageAreaRepository : GenericRepository<Domain.Model.StorageArea.StorageArea>, IStorageAreaRepository
    {
        public StorageAreaRepository(AbsanteeContext context) : base(context)
        {
        }

        // Add
        public new void Add(Domain.Model.StorageArea.StorageArea entity)
        {
            var dataModel = StorageAreaMapper.ToDataModel(entity);
            _context.Set<StorageAreaDataModel>().Add(dataModel);
        }

        // AddRange
        public new void AddRange(IEnumerable<Domain.Model.StorageArea.StorageArea> entities)
        {
            var dataModels = entities.Select(StorageAreaMapper.ToDataModel);
            _context.Set<StorageAreaDataModel>().AddRange(dataModels);
        }

        // GetById (int)
        public new Domain.Model.StorageArea.StorageArea? GetById(int id)
        {
            var dataModel = _context.Set<StorageAreaDataModel>().Find((long)id);
            if (dataModel == null) return null;
            
            // Cast explícito de IStorageArea para StorageArea
            return (Domain.Model.StorageArea.StorageArea)StorageAreaMapper.ToDomain(dataModel);
        }

        // GetById (Guid)
        public new Domain.Model.StorageArea.StorageArea? GetById(Guid id)
        {
            throw new NotImplementedException("StorageArea uses long IDs, not Guid");
        }

        // GetAll
        public new IEnumerable<Domain.Model.StorageArea.StorageArea> GetAll()
        {
            var dataModels = _context.Set<StorageAreaDataModel>().ToList();
            // Cast explícito de IStorageArea para StorageArea
            return dataModels.Select(dm => (Domain.Model.StorageArea.StorageArea)StorageAreaMapper.ToDomain(dm));
        }

        // Find
        public new IEnumerable<Domain.Model.StorageArea.StorageArea> Find(Expression<Func<Domain.Model.StorageArea.StorageArea, bool>> expression)
        {
            var allEntities = GetAll();
            return allEntities.Where(expression.Compile());
        }

        // Remove
        public new void Remove(Domain.Model.StorageArea.StorageArea entity)
        {
            var dataModel = StorageAreaMapper.ToDataModel(entity);
            _context.Set<StorageAreaDataModel>().Remove(dataModel);
        }

        // RemoveRange
        public new void RemoveRange(IEnumerable<Domain.Model.StorageArea.StorageArea> entities)
        {
            var dataModels = entities.Select(StorageAreaMapper.ToDataModel);
            _context.Set<StorageAreaDataModel>().RemoveRange(dataModels);
        }
        
        public void Update(Domain.Model.StorageArea.StorageArea entity)
        {
            var existingDataModel = _context.Set<StorageAreaDataModel>().Find(entity.Id);
            if (existingDataModel != null)
            {
                existingDataModel.Name = entity.Name;
                existingDataModel.Location = entity.Location;
            }
        }
    }
}