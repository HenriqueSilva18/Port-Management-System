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
using Domain.IRepository.Vessel; 
using Domain.Factory.Vessel;
using DataModel.Repository.Vessel;
using Domain.IRepository.Dock;
using Domain.Factory.Dock;
using DataModel.Repository.Dock;
using Domain.IRepository.VisitNotification;
using Domain.Factory.VisitNotification;
using DataModel.Repository.VisitNotification;
using Domain.IRepository.Qualification;
using Domain.Factory.Qualification;
using DataModel.Repository.Qualification;

namespace DataModel.UnitOfWork
{
    public class UnitOfWork : IUnitOfWork
    {
        private readonly PiraeusPortContext _context;
        private IGenericRepository _genericRepository;
        private IStorageAreaRepository _storageAreaRepository;
        private readonly IStorageAreaFactory _storageAreaFactory;   
        
        private IManifestRepository _manifestRepository;
        private IManifestEntryRepository _manifestEntryRepository;
        private readonly IManifestFactory _manifestFactory;
        private readonly IManifestEntryFactory _manifestEntryFactory;
        
        private IVesselTypeRepository _vesselTypeRepository;
        private readonly IVesselTypeFactory _vesselTypeFactory;
        
        private IDockRepository _dockRepository;
        private readonly IDockFactory _dockFactory;
        
        private INotificationRepository _notificationRepository;
        private readonly INotificationFactory _notificationFactory;
        private ISafetyOfficerRepository _safetyOfficerRepository;
        
        private IQualificationRepository _qualificationRepository;
        private readonly IQualificationFactory _qualificationFactory;

        public UnitOfWork(PiraeusPortContext context,
            IStorageAreaFactory storageAreaFactory,
            IManifestFactory manifestFactory,
            IManifestEntryFactory manifestEntryFactory,
            IVesselTypeFactory vesselTypeFactory,
            IDockFactory dockFactory,
            INotificationFactory notificationFactory,
            IQualificationFactory qualificationFactory)
        {
            _context = context;
            _storageAreaFactory = storageAreaFactory;
            _manifestFactory = manifestFactory;
            _manifestEntryFactory = manifestEntryFactory;
            _vesselTypeFactory = vesselTypeFactory;
            _dockFactory = dockFactory;
            _notificationFactory = notificationFactory;
            _qualificationFactory = qualificationFactory;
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
        
        public IVesselTypeRepository VesselTypeRepository
        {
            get
            {
                return _vesselTypeRepository ??= new VesselTypeRepository(_context, _vesselTypeFactory);
            }
        }
        
        public IDockRepository DockRepository
        {
            get
            {
                return _dockRepository ??= new DockRepository(_context, _dockFactory, _vesselTypeFactory);
            }
        }
        
        public ISafetyOfficerRepository SafetyOfficerRepository
        {
            get
            {
                return _safetyOfficerRepository ??= new SafetyOfficerRepository(_context);
            }
        }
        
        public INotificationRepository NotificationRepository
        {
            get
            {
                return _notificationRepository ??= new NotificationRepository(
                    _context, 
                    _notificationFactory
                );
            }
        }
        
        public IQualificationRepository QualificationRepository
        {
            get
            {
                return _qualificationRepository ??= new QualificationRepository(_context); 
            }
        }

        public void Dispose()
        {
            _context.Dispose();
        }
    }
}
