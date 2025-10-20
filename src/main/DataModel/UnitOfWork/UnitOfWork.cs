using Domain.IRepository;
using Domain.IRepository.StorageArea;
using DataModel.Repository;
using DataModel.Repository.StorageArea;
using DataModel.Mapper;
using Domain.Factory.StorageArea;
using Microsoft.EntityFrameworkCore;
using Domain.IRepository.CargoManifest;
using Domain.Factory.CargoManifest;
using DataModel.Repository.CargoManifest;

namespace DataModel.UnitOfWork
{
    public class UnitOfWork : IUnitOfWork
    {
        private readonly AbsanteeContext _context;
        private IGenericRepository _genericRepository;
        private IStorageAreaRepository _storageAreaRepository;
        private readonly IStorageAreaFactory _storageAreaFactory;   
        
        private IManifestRepository _manifestRepository;
        private IManifestEntryRepository _manifestEntryRepository;
        private readonly IManifestFactory _manifestFactory;
        private readonly IManifestEntryFactory _manifestEntryFactory;

        public UnitOfWork(AbsanteeContext context,
            IStorageAreaFactory storageAreaFactory,
            IManifestFactory manifestFactory,
            IManifestEntryFactory manifestEntryFactory)
        {
            _context = context;
            _storageAreaFactory = storageAreaFactory;
            _manifestFactory = manifestFactory;
            _manifestEntryFactory = manifestEntryFactory;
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
        
        public IManifestRepository ManifestRepository
        {
            get
            {
                return _manifestRepository ??= new ManifestRepository(_context, _manifestFactory, _manifestEntryFactory);
            }
        }

        public IManifestEntryRepository ManifestEntryRepository
        {
            get
            {
                return _manifestEntryRepository ??= new ManifestEntryRepository(_context, _manifestEntryFactory);
            }
        }

        public void Dispose()
        {
            _context.Dispose();
        }
    }
}
