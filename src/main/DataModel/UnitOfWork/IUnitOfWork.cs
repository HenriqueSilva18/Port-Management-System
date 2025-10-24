using Domain.IRepository;
using Domain.IRepository.StorageArea;
using Domain.IRepository.CargoManifest;
using Domain.IRepository.Vessel;
using Domain.IRepository.Dock;
using Domain.IRepository.VisitNotification;

namespace DataModel.UnitOfWork;

public interface IUnitOfWork : IDisposable
{
    IGenericRepository Generic { get; }
    IStorageAreaRepository StorageAreaRepository { get; }
    
    IManifestRepository ManifestRepository { get; }
    IManifestEntryRepository ManifestEntryRepository { get; }
    IVesselTypeRepository VesselTypeRepository { get; }
    IDockRepository DockRepository { get; }
    INotificationRepository NotificationRepository { get; }
    Task<int> CompleteAsync();
}
