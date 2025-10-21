using Domain.IRepository;
using Domain.IRepository.StorageArea;
using Domain.IRepository.CargoManifest;
using Domain.IRepository.Vessel;

namespace DataModel.UnitOfWork;

public interface IUnitOfWork : IDisposable
{
    IGenericRepository Generic { get; }
    IStorageAreaRepository StorageAreaRepository { get; }
    
    IManifestRepository ManifestRepository { get; }
    IManifestEntryRepository ManifestEntryRepository { get; }
    IVesselTypeRepository VesselTypeRepository { get; }

    Task<int> CompleteAsync();
}
