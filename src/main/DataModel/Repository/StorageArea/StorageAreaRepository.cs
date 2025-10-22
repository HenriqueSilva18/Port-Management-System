using DataModel.Mapper.StorageArea;
using DataModel.Model;
using Domain.IRepository.StorageArea;
using Domain.Factory.StorageArea;
using System.Linq.Expressions;
using System.Text.Json;

namespace DataModel.Repository.StorageArea
{
    public class StorageAreaRepository : GenericRepository<Domain.Model.StorageArea.StorageArea>, IStorageAreaRepository
    {
        private readonly StorageAreaMapper _storageAreaMapper;

        public StorageAreaRepository(PiraeusPortContext context, IStorageAreaFactory storageAreaFactory)
            : base(context)
        {
            _storageAreaMapper = new StorageAreaMapper(storageAreaFactory);
        }

        // Add
        public new void Add(Domain.Model.StorageArea.StorageArea entity)
        {
            var dataModel = _storageAreaMapper.ToDataModel(entity);
            _context.Set<StorageAreaDataModel>().Add(dataModel);
        }

        // AddRange
        public new void AddRange(IEnumerable<Domain.Model.StorageArea.StorageArea> entities)
        {
            var dataModels = entities.Select(_storageAreaMapper.ToDataModel);
            _context.Set<StorageAreaDataModel>().AddRange(dataModels);
        }

        // GetById
        public new Domain.Model.StorageArea.StorageArea? GetById(string id)
        {
            var dataModel = _context.Set<StorageAreaDataModel>().Find(id);
            if (dataModel == null) return null;

            return _storageAreaMapper.ToDomain(dataModel);
        }

        // GetAll
        public new IEnumerable<Domain.Model.StorageArea.StorageArea> GetAll()
        {
            var dataModels = _context.Set<StorageAreaDataModel>().ToList();
            return _storageAreaMapper.ToDomain(dataModels);
        }

        // Find
        public new IEnumerable<Domain.Model.StorageArea.StorageArea> Find(
            Expression<Func<Domain.Model.StorageArea.StorageArea, bool>> expression)
        {
            var allEntities = GetAll();
            return allEntities.Where(expression.Compile());
        }

        // Remove
        public new void Remove(Domain.Model.StorageArea.StorageArea entity)
        {
            var idString = entity.Id.Value;
            var dataModel = _context.Set<StorageAreaDataModel>().Find(idString);
            if (dataModel != null)
            {
                _context.Set<StorageAreaDataModel>().Remove(dataModel);
            }
        }

        // RemoveRange
        public new void RemoveRange(IEnumerable<Domain.Model.StorageArea.StorageArea> entities)
        {
            var dataModels = entities.Select(_storageAreaMapper.ToDataModel);
            _context.Set<StorageAreaDataModel>().RemoveRange(dataModels);
        }

        // Update
        public void Update(Domain.Model.StorageArea.StorageArea entity)
        {
            var idString = entity.Id.Value;
            var existingDataModel = _context.Set<StorageAreaDataModel>().Find(idString);
            if (existingDataModel != null)
            {
                _storageAreaMapper.UpdateDataModel(existingDataModel, entity);
                _context.Set<StorageAreaDataModel>().Update(existingDataModel);
            }
        }
        
        public void InitializeCounter()
        {
            var lastId = _context.Set<StorageAreaDataModel>()
                .OrderByDescending(s => s.Id)
                .Select(s => s.Id)
                .FirstOrDefault();

            if (!string.IsNullOrEmpty(lastId) && lastId.StartsWith("STO"))
            {
                if (int.TryParse(lastId.Substring(3), out int numberPart))
                {
                    StorageAreaFactory.SetCounter(numberPart);
                }
            }
        }

    }
}