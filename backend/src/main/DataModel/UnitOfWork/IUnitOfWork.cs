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
    IVesselRecordRepository VesselRecordRepository { get; }
    IDockRepository DockRepository { get; }
    INotificationRepository NotificationRepository { get; }
    IVisitExecutionRepository VisitExecutionRepository { get; }
    IQualificationRepository QualificationRepository { get; }
    
    ISafetyOfficerRepository SafetyOfficerRepository  { get; }

    IOrganizationRepository OrganizationRepository { get; }
    IRepresentativeRepository RepresentativeRepository { get; }
    IStaffMemberRepository StaffMemberRepository { get; }
 
    
    
    Task<int> CompleteAsync();
}