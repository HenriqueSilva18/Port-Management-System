using Domain.IRepository;
using Domain.IRepository.StorageArea;
using Domain.IRepository.CargoManifest;
using Domain.IRepository.Vessel;
using Domain.IRepository.Dock;
using Domain.IRepository.VisitNotification;
using Domain.IRepository.Qualification;
using Domain.IRepository.HumanResource; // Novo Repositório
using DataModel.Repository;
using Microsoft.EntityFrameworkCore;
using System;
using System.Threading.Tasks;


namespace DataModel.UnitOfWork
{
    /// <summary>
    /// Implementação da Unidade de Trabalho que gerencia as transações de persistência
    /// e fornece acesso a todos os repositórios.
    /// Esta versão é robusta, injetando interfaces de repositório diretamente.
    /// </summary>
    public class UnitOfWork : IUnitOfWork
    {
        private readonly PiraeusPortContext _context;
        
        // Repositórios injetados diretamente
        public IGenericRepository Generic { get; }
        public IStorageAreaRepository StorageAreaRepository { get; }
        public IManifestRepository ManifestRepository { get; }
        public IManifestEntryRepository ManifestEntryRepository { get; }
        public IVesselTypeRepository VesselTypeRepository { get; }
        public IDockRepository DockRepository { get; }
        public INotificationRepository NotificationRepository { get; }
        public IQualificationRepository QualificationRepository { get; }
        public IStaffMemberRepository StaffMemberRepository { get; } // Novo Repositório
        
        public ISafetyOfficerRepository SafetyOfficerRepository  { get; }

        public UnitOfWork(
            PiraeusPortContext context,
            IGenericRepository genericRepository,
            IStorageAreaRepository storageAreaRepository,
            IManifestRepository manifestRepository,
            IManifestEntryRepository manifestEntryRepository,
            IVesselTypeRepository vesselTypeRepository,
            IDockRepository dockRepository,
            INotificationRepository notificationRepository,
            IQualificationRepository qualificationRepository,
            IStaffMemberRepository staffMemberRepository, // Injeção do novo Repositório
            ISafetyOfficerRepository safetyOfficerRepository)
        {
            _context = context;
            
            // Atribuições diretas dos repositórios
            Generic = genericRepository;
            StorageAreaRepository = storageAreaRepository;
            ManifestRepository = manifestRepository;
            ManifestEntryRepository = manifestEntryRepository;
            VesselTypeRepository = vesselTypeRepository;
            DockRepository = dockRepository;
            NotificationRepository = notificationRepository;
            QualificationRepository = qualificationRepository;
            StaffMemberRepository = staffMemberRepository;
            SafetyOfficerRepository = safetyOfficerRepository;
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
