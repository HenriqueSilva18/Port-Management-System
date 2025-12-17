using Domain.IRepository;
using Domain.IRepository.StorageArea;
using Domain.IRepository.CargoManifest;
using Domain.IRepository.Vessel;
using Domain.IRepository.Dock;
using Domain.IRepository.VisitNotification;
using Domain.IRepository.Qualification;
using Domain.IRepository.HumanResource;
using Domain.IRepository.ShippingAgent;
// using Domain.IRepository.PrivacyPolicy;
// using Domain.IRepository.ComplementaryTask;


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
    
    // Privacy Policy repositories (US 4.5.1)
    // IPrivacyPolicyRepository PrivacyPolicies { get; }
    // IUserPolicyAcceptanceRepository UserPolicyAcceptances { get; }
    // IComplementaryTaskRepository ComplementaryTasks { get; }
 
    
    
    Task<int> CompleteAsync();
}