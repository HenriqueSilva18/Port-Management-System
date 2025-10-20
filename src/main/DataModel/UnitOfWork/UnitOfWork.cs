using Domain.IRepository;
using Domain.IRepository.StorageArea;
using DataModel.Repository;
using DataModel.Repository.StorageArea;
using DataModel.Mapper;
using Domain.Factory.StorageArea;
using Microsoft.EntityFrameworkCore;

namespace DataModel.UnitOfWork
{
    public class UnitOfWork : IUnitOfWork
    {
        private readonly AbsanteeContext _context;
        private IGenericRepository _genericRepository;
        private IStorageAreaRepository _storageAreaRepository;
        private readonly IStorageAreaFactory _storageAreaFactory;   

        public UnitOfWork(AbsanteeContext context)
        {
            _context = context;
        }

        public IGenericRepository Generic
        {
            get
            {
                return _genericRepository ??= new GenericRepository(_context);
            }
        }

        public IStorageAreaRepository StorageAreaRepository
        {
            get
            {
                return _storageAreaRepository ??= new StorageAreaRepository(_context, _storageAreaFactory);
            }
        }

        public async Task<int> CompleteAsync()
        {
            return await _context.SaveChangesAsync();
        }

        public void Dispose()
        {
            _context.Dispose();
        }
    }
}
