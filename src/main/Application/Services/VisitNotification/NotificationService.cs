using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

// // Usings for Application Layer
using Application.DTO.VisitNotification;
using Application.DTO.CargoManifest;
using Application.Utils; // // For IdentifierUtils helper

// // Usings for Domain/Infra Layer
using Domain.IRepository.VisitNotification;
using Domain.IRepository.CargoManifest;
using Domain.Factory.VisitNotification;
using Domain.Factory.CargoManifest;
using Domain.Model.VisitNotification;
using Domain.Model.Shared;
using Domain.Model.Vessel;
using Domain.Model.CargoManifest;

namespace Application.Services.VisitNotification
{
    // // Implementation of the INotificationService.
    public class NotificationService : INotificationService
    {
        private readonly INotificationRepository _notificationRepository;
        private readonly IManifestRepository _manifestRepository;
        private readonly INotificationFactory _notificationFactory;
        private readonly IManifestFactory _manifestFactory;
        private readonly IManifestEntryFactory _manifestEntryFactory; // // Needed for Manifest creation logic
        
        private readonly IManifestEntryRepository _manifestEntryRepository; // // Needed for sequential ID generation

        // // Remember: Add ILogger here for logging errors.

        public NotificationService(
            INotificationRepository notificationRepository,
            IManifestRepository manifestRepository,
            IManifestEntryRepository manifestEntryRepository,
            INotificationFactory notificationFactory,
            IManifestFactory manifestFactory,
            IManifestEntryFactory manifestEntryFactory)
        {
            _notificationRepository = notificationRepository ?? throw new ArgumentNullException(nameof(notificationRepository));
            _manifestRepository = manifestRepository ?? throw new ArgumentNullException(nameof(manifestRepository));
            _manifestEntryRepository = manifestEntryRepository ?? throw new ArgumentNullException(nameof(manifestEntryRepository));
            _notificationFactory = notificationFactory ?? throw new ArgumentNullException(nameof(notificationFactory));
            _manifestFactory = manifestFactory ?? throw new ArgumentNullException(nameof(manifestFactory));
            _manifestEntryFactory = manifestEntryFactory ?? throw new ArgumentNullException(nameof(manifestEntryFactory));
        }

        // // Helper to map CrewInformationDTO to Domain VO
        private CrewInformation MapCrewInfoDTOToDomain(CrewInformationDTO dto)
        {
            var safetyOfficers = dto.SafetyOfficers.Select(so => new SafetyOfficer(so.Name, so.CertificationNumber)).ToList();
            return new CrewInformation(dto.CaptainName, dto.NumCrewMembers, safetyOfficers);
        }
        
        // // Helper to Map a ManifestDTO to Domain Manifest (including Entries and generating IDs)
        private Manifest MapManifestDTOToDomain(ManifestDTO dto, string newNotificationId, ref string lastManifestId, ref string lastEntryId, ref int manifestCounter)
        {
            // // --- 1. Generate Manifest ID ---
            string newManifestIdValue = IdentifierUtils.GenerateNextId("CMF", lastManifestId, "CMF0000001", manifestCounter);
            
            // // The Manifest Factory requires the IDs of the parent Notification and itself
            var manifest = _manifestFactory.NewManifest(
                newManifestIdValue,
                newNotificationId,
                dto.Description,
                dto.OperationType
            );
            
            // // 2. Add Entries (generating sequential IDs for children)
            int entryCounter = 0;
            foreach (var entryDTO in dto.ManifestEntries)
            {
                // // Generate sequential ID for ManifestEntry
                string newEntryIdValue = IdentifierUtils.GenerateNextId("MFE", lastEntryId, "MFE0000001", entryCounter);

                var entry = new ManifestEntry(
                    new Identifier(newEntryIdValue),
                    new Identifier(newManifestIdValue),
                    entryDTO.Description,
                    new ContainerISO(entryDTO.ContainerISO),
                    entryDTO.CargoType,
                    new Position(entryDTO.Bay, entryDTO.Row, entryDTO.Tier)
                );
                manifest.AddManifestEntry(entry);
                
                // // Update counters for the next iteration/next Manifest
                lastEntryId = newEntryIdValue; 
                entryCounter++;
            }
            
            // // Update the primary counter for the next Manifest
            lastManifestId = newManifestIdValue;
            manifestCounter++;

            return manifest;
        }

        // // --- Retrieval Methods ---

        public async Task<IEnumerable<NotificationDTO>> GetAllAsync()
        {
            var notifications = await _notificationRepository.GetAllAsync();
            return NotificationDTO.ToDTO(notifications);
        }

        public async Task<NotificationDTO?> GetByIdAsync(string notificationId)
        {
            try
            {
                var id = new Identifier(notificationId);
                var notification = await _notificationRepository.GetByIdAsync(id);
                return notification == null ? null : NotificationDTO.ToDTO(notification);
            }
            catch (ArgumentException)
            {
                // // Log invalid ID format
                return null;
            }
        }
        
        // // ... (other Get/Find methods using IManifestRepository criteria logic) ...
        public async Task<IEnumerable<NotificationDTO>> GetNotificationsByAgentAsync(string representativeId)
        {
            try
            {
                var repId = new Identifier(representativeId);
                var notifications = await _notificationRepository.GetByRepresentativeIdAsync(repId);
                return NotificationDTO.ToDTO(notifications);
            }
            catch (ArgumentException) { return new List<NotificationDTO>(); }
        }

        public async Task<IEnumerable<NotificationDTO>> FindNotificationsByCriteriaAsync(
            string? representativeId = null,
            string? organizationId = null,
            string? vesselIMO = null,
            NotificationStatus? status = null,
            DateTime? startDate = null,
            DateTime? endDate = null)
        {
            // // Convert string IDs to Domain Value Objects safely
            Identifier? repId = representativeId != null ? new Identifier(representativeId) : null;
            Identifier? orgId = organizationId != null ? new Identifier(organizationId) : null;
            IMO? imo = vesselIMO != null ? new IMO(vesselIMO) : null;

            var notifications = await _notificationRepository.FindByCriteriaAsync(
                repId, orgId, imo, status, startDate, endDate);

            return NotificationDTO.ToDTO(notifications);
        }

        // // --- Creation and Submission Methods ---

        public async Task<NotificationDTO?> AddNotificationAsync(NotificationDTO notificationDTO, List<string> errorMessages)
        {
            try
            {
                // // 1. Generate new Notification ID
                var lastNotifId = await _notificationRepository.GetLastNotificationIdAsync();
                string newNotifIdValue = IdentifierUtils.GenerateNextId("NTF", lastNotifId?.Value, "NTF0000001");
                
                // // 2. Get last Manifest and Entry IDs for sequential generation
                var lastManifestIdDomain = await _manifestRepository.GetLastManifestIdAsync();
                string lastManifestId = lastManifestIdDomain?.Value ?? "CMF0000000";
                
                var lastEntryIdDomain = await _manifestEntryRepository.GetLastManifestEntryIdAsync();
                string lastEntryId = lastEntryIdDomain?.Value ?? "MFE0000000";
                
                // // 3. Create Manifests and their Entries, generating IDs sequentially
                List<Manifest> manifests = new List<Manifest>();
                int manifestCounter = 0;
                
                foreach(var manifestDTO in notificationDTO.Manifests)
                {
                    Manifest manifest = MapManifestDTOToDomain(
                        manifestDTO, 
                        newNotifIdValue, 
                        ref lastManifestId, // // Passed by reference to update the max ID
                        ref lastEntryId,    // // Passed by reference to update the max ID
                        ref manifestCounter
                    );
                    manifests.Add(manifest);
                }

                // // 4. Create the Aggregate Root
                var notification = _notificationFactory.NewNotification(
                    newNotifIdValue,
                    notificationDTO.RepresentativeId,
                    notificationDTO.OrganizationId,
                    notificationDTO.VesselIMO,
                    notificationDTO.CargoVolume,
                    notificationDTO.SpecialRequirements,
                    notificationDTO.ExpectedArrival,
                    notificationDTO.ExpectedDeparture,
                    notificationDTO.CargoType,
                    notificationDTO.CrewInfo.CaptainName,
                    notificationDTO.CrewInfo.NumCrewMembers,
                    notificationDTO.CrewInfo.SafetyOfficers.Select(s => Tuple.Create(s.Name, s.CertificationNumber)),
                    manifests
                );
                
                // // 5. Save (Notification and all its Manifest/Entry children)
                var savedNotification = await _notificationRepository.Add(notification);
                
                // // 6. Return
                return NotificationDTO.ToDTO(savedNotification);
            }
            catch (Exception ex)
            {
                // // Log exception (validation error, unique key violation, etc.)
                errorMessages.Add(ex.Message);
                return null;
            }
        }
        
        public async Task<NotificationDTO?> SubmitNotificationAsync(string notificationId, List<string> errorMessages)
        {
            try
            {
                var id = new Identifier(notificationId);
                var notification = await _notificationRepository.GetByIdAsync(id);

                if (notification == null) { errorMessages.Add("Notification not found."); return null; }
                
                // // Call the Domain behavior method
                notification.Submit(); // // Enforces all submission rules
                
                var updatedNotification = await _notificationRepository.Update(notification, errorMessages);

                return updatedNotification == null ? null : NotificationDTO.ToDTO(updatedNotification);
            }
            catch (Exception ex)
            {
                 // // Catches InvalidOperationException from Domain rules
                errorMessages.Add(ex.Message);
                return null;
            }
        }

        // // --- Update and Status Change Methods ---
        
        public async Task<NotificationDTO?> UpdateNotificationDetailsAsync(string notificationId, NotificationDTO updateDTO, List<string> errorMessages)
        {
             try
            {
                var id = new Identifier(notificationId);
                var notification = await _notificationRepository.GetByIdAsync(id);

                if (notification == null) { errorMessages.Add("Notification not found."); return null; }

                // // 1. Update primitive fields
                notification.UpdateSchedule(updateDTO.ExpectedArrival, updateDTO.ExpectedDeparture);
                notification.UpdateCargoDetails(updateDTO.CargoVolume, updateDTO.CargoType, updateDTO.SpecialRequirements);
                
                // // 2. Update Crew Information VO
                CrewInformation newCrewInfo = MapCrewInfoDTOToDomain(updateDTO.CrewInfo);
                notification.UpdateCrewInformation(newCrewInfo);
                
                var updatedNotification = await _notificationRepository.Update(notification, errorMessages);

                return updatedNotification == null ? null : NotificationDTO.ToDTO(updatedNotification);
            }
            catch (Exception ex)
            {
                errorMessages.Add(ex.Message);
                return null;
            }
        }
        
        public async Task<NotificationDTO?> WithdrawNotificationAsync(string notificationId, List<string> errorMessages)
        {
            try
            {
                var id = new Identifier(notificationId);
                var notification = await _notificationRepository.GetByIdAsync(id);

                if (notification == null) { errorMessages.Add("Notification not found."); return null; }

                notification.Withdraw(); // // Call the Domain behavior method
                
                var updatedNotification = await _notificationRepository.Update(notification, errorMessages);

                return updatedNotification == null ? null : NotificationDTO.ToDTO(updatedNotification);
            }
            catch (Exception ex)
            {
                errorMessages.Add(ex.Message);
                return null;
            }
        }

        // // --- Officer Actions ---

        public async Task<NotificationDTO?> ApproveNotificationAsync(string notificationId, string officerId, string assignedDockId, List<string> errorMessages)
        {
            try
            {
                var notifId = new Identifier(notificationId);
                // // Assuming officerId follows Identifier format (based on discussion)
                var officerIdentifier = new Identifier(officerId); 
                var dockIdentifier = new Identifier(assignedDockId);
                var notification = await _notificationRepository.GetByIdAsync(notifId);

                if (notification == null) { errorMessages.Add("Notification not found."); return null; }
                
                notification.Approve(dockIdentifier, officerIdentifier); // // Call the Domain behavior method
                
                var updatedNotification = await _notificationRepository.Update(notification, errorMessages);

                return updatedNotification == null ? null : NotificationDTO.ToDTO(updatedNotification);
            }
            catch (Exception ex)
            {
                errorMessages.Add(ex.Message);
                return null;
            }
        }
        
        public async Task<NotificationDTO?> RejectNotificationAsync(string notificationId, string officerId, string reason, List<string> errorMessages)
        {
            try
            {
                var notifId = new Identifier(notificationId);
                var officerIdentifier = new Identifier(officerId);
                var notification = await _notificationRepository.GetByIdAsync(notifId);

                if (notification == null) { errorMessages.Add("Notification not found."); return null; }
                
                notification.Reject(reason, officerIdentifier); // // Call the Domain behavior method
                
                var updatedNotification = await _notificationRepository.Update(notification, errorMessages);

                return updatedNotification == null ? null : NotificationDTO.ToDTO(updatedNotification);
            }
            catch (Exception ex)
            {
                errorMessages.Add(ex.Message);
                return null;
            }
        }
    }
}