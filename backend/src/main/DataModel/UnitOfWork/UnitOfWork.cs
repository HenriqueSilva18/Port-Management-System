using Domain.IRepository;
using Domain.IRepository.StorageArea;
using Domain.IRepository.CargoManifest;
using Domain.IRepository.Vessel;
using Domain.IRepository.Dock;
using Domain.IRepository.VisitNotification;
using Domain.IRepository.Qualification;
using Domain.IRepository.HumanResource;
// using Domain.IRepository.PrivacyPolicy;
// using DataModel.Repository.PrivacyPolicy;
using Domain.IRepository.ComplementaryTask;
using DataModel.Repository.ComplementaryTask;
using DataModel.Repository;
using Microsoft.EntityFrameworkCore;
using System;
using System.Threading.Tasks;
using Domain.IRepository.ShippingAgent;


namespace DataModel.UnitOfWork
{
    
    public class UnitOfWork : IUnitOfWork
    {
        private readonly PiraeusPortContext _context;
        
        
        public IGenericRepository Generic { get; }
        public IStorageAreaRepository StorageAreaRepository { get; }
        public IManifestRepository ManifestRepository { get; }
        public IManifestEntryRepository ManifestEntryRepository { get; }
        public IVesselTypeRepository VesselTypeRepository { get; }
        public IDockRepository DockRepository { get; }
        public INotificationRepository NotificationRepository { get; }
        public IVisitExecutionRepository VisitExecutionRepository { get; }
        public IQualificationRepository QualificationRepository { get; }
        public IStaffMemberRepository StaffMemberRepository { get; } 
        public IOrganizationRepository OrganizationRepository { get; }
        public IRepresentativeRepository RepresentativeRepository { get; }
        public IVesselRecordRepository VesselRecordRepository { get; }
        
        public ISafetyOfficerRepository SafetyOfficerRepository  { get; }
        
        // Privacy Policy repositories (US 4.5.1)
        // public IPrivacyPolicyRepository PrivacyPolicies { get; private set; }
        // public IUserPolicyAcceptanceRepository UserPolicyAcceptances { get; private set; }
        public IComplementaryTaskRepository ComplementaryTasks { get; private set; }

        public UnitOfWork(
            PiraeusPortContext context,
            IGenericRepository genericRepository,
            IStorageAreaRepository storageAreaRepository,
            IManifestRepository manifestRepository,
            IManifestEntryRepository manifestEntryRepository,
            IVesselTypeRepository vesselTypeRepository,
            IDockRepository dockRepository,
            INotificationRepository notificationRepository,
            IVisitExecutionRepository visitExecutionRepository,
            IQualificationRepository qualificationRepository,
            IStaffMemberRepository staffMemberRepository, 
            IOrganizationRepository organizationRepository,
            ISafetyOfficerRepository safetyOfficerRepository,
            IRepresentativeRepository representativeRepository,
            IVesselRecordRepository vesselRecordRepository,
            // IPrivacyPolicyRepository privacyPolicyRepository,
            // IUserPolicyAcceptanceRepository userPolicyAcceptanceRepository,
            IComplementaryTaskRepository complementaryTaskRepository)
        {
            _context = context;
            
            
            Generic = genericRepository;
            StorageAreaRepository = storageAreaRepository;
            ManifestRepository = manifestRepository;
            ManifestEntryRepository = manifestEntryRepository;
            VesselTypeRepository = vesselTypeRepository;
            DockRepository = dockRepository;
            NotificationRepository = notificationRepository;
            VisitExecutionRepository = visitExecutionRepository;
            QualificationRepository = qualificationRepository;
            StaffMemberRepository = staffMemberRepository;
            OrganizationRepository = organizationRepository;
            SafetyOfficerRepository = safetyOfficerRepository;
            RepresentativeRepository = representativeRepository;
            VesselRecordRepository = vesselRecordRepository;
            // PrivacyPolicies = privacyPolicyRepository;
            // UserPolicyAcceptances = userPolicyAcceptanceRepository;
            ComplementaryTasks = complementaryTaskRepository;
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
