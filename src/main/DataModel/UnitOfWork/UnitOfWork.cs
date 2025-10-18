using Domain.IRepository;
using Domain.IRepository.StorageArea;
using DataModel.Repository;
using DataModel.Repository.StorageArea;
using DataModel.Mapper;
using Microsoft.EntityFrameworkCore;

namespace DataModel.UnitOfWork
{
    public class UnitOfWork : IUnitOfWork
    {
        private readonly AbsanteeContext _context;
        private readonly ColaboratorMapper _colaboratorMapper;
        private IGenericRepository _genericRepository;
        private IColaboratorRepository _colaboratorRepository;
        private IStorageAreaRepository _storageAreaRepository;

        public UnitOfWork(AbsanteeContext context, ColaboratorMapper colaboratorMapper)
        {
            _context = context;
            _colaboratorMapper = colaboratorMapper;
        }

        public IGenericRepository Generic
        {
            get
            {
                return _genericRepository ??= new GenericRepository(_context);
            }
        }

        public IColaboratorRepository ColaboratorRepository
        {
            get
            {
                return _colaboratorRepository ??= new ColaboratorRepository(_context, _colaboratorMapper);
            }
        }

        public IStorageAreaRepository StorageAreaRepository
        {
            get
            {
                return _storageAreaRepository ??= new StorageAreaRepository(_context);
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