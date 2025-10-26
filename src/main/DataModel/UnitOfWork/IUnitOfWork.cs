using Domain.IRepository;
using Domain.IRepository.StorageArea;
using Domain.IRepository.CargoManifest;
using Domain.IRepository.Vessel;
using Domain.IRepository.Dock;
using Domain.IRepository.VisitNotification;
using Domain.IRepository.Qualification;
using Domain.IRepository.HumanResource;
using Domain.IRepository.ShippingAgent;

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
    IQualificationRepository QualificationRepository { get; }
    
    ISafetyOfficerRepository SafetyOfficerRepository  { get; }

    IOrganizationRepository OrganizationRepository { get; }
    IRepresentativeRepository RepresentativeRepository { get; }
    IStaffMemberRepository StaffMemberRepository { get; } 
    IVesselRecordRepository VesselRecordRepository { get; }
    
    Task<int> CompleteAsync();
}