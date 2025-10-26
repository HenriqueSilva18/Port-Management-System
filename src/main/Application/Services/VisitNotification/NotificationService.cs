using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using System.Transactions; // Required for TransactionScope (optional but good practice)

// Application Layer
using Application.DTO.VisitNotification;
using Application.DTO.CargoManifest; // Added
using Application.Utils;

// Domain/Infra Layer
using Domain.IRepository.VisitNotification;
using Domain.IRepository.CargoManifest; // Added
using Domain.Factory.VisitNotification;
using Domain.Factory.CargoManifest; // Added
using Domain.Model.VisitNotification;
using Domain.Model.Shared;
using Domain.Model.Vessel;
using Domain.Model.CargoManifest;
// Assuming you create this repository interface
// using Domain.IRepository.VisitNotification; // Placeholder for SafetyOfficer repo (If needed)
using DataModel.UnitOfWork; // Added for IUnitOfWork

namespace Application.Services.VisitNotification
{
    // Implementation of the INotificationService.
    public class NotificationService : INotificationService
    {
        // Use UnitOfWork to manage transaction
        private readonly IUnitOfWork _unitOfWork;
        private readonly INotificationFactory _notificationFactory;
        private readonly IManifestFactory _manifestFactory;         // Added
        private readonly IManifestEntryFactory _manifestEntryFactory; // Added
        // Placeholder - you need to create ISafetyOfficerRepository if needed for SAF ID generation
        // private readonly ISafetyOfficerRepository _safetyOfficerRepository;
        private readonly ISafetyOfficerRepository _safetyOfficerRepository;

        public NotificationService(
            IUnitOfWork unitOfWork, // Inject IUnitOfWork
            INotificationFactory notificationFactory,
            IManifestFactory manifestFactory,         // Inject Manifest Factory
            IManifestEntryFactory manifestEntryFactory, // Inject Manifest Entry Factory
            ISafetyOfficerRepository safetyOfficerRepository
            // ISafetyOfficerRepository safetyOfficerRepository // Inject Safety Officer Repo if needed
            )
        {
            _unitOfWork = unitOfWork ?? throw new ArgumentNullException(nameof(unitOfWork));
            _notificationFactory = notificationFactory ?? throw new ArgumentNullException(nameof(notificationFactory));
            _manifestFactory = manifestFactory ?? throw new ArgumentNullException(nameof(manifestFactory));             // Store injected factory
            _manifestEntryFactory = manifestEntryFactory ?? throw new ArgumentNullException(nameof(manifestEntryFactory)); // Store injected factory
            _safetyOfficerRepository = safetyOfficerRepository ?? throw new ArgumentNullException(nameof(safetyOfficerRepository));
            // _safetyOfficerRepository = safetyOfficerRepository ?? throw new ArgumentNullException(nameof(safetyOfficerRepository));
        }

        // --- Retrieval Methods (No changes needed here) ---

        public async Task<IEnumerable<NotificationDTO>> GetAllAsync()
        {
            var notifications = await _unitOfWork.NotificationRepository.GetAllAsync();
            // Need to load Manifests separately if we want to display them with Notification list
            // For now, NotificationDTO doesn't include manifests directly
            return NotificationDTO.ToDTO(notifications);
        }

        public async Task<NotificationDTO?> GetByIdAsync(string notificationId)
        {
            try {
                var id = new Identifier(notificationId);
                var notification = await _unitOfWork.NotificationRepository.GetByIdAsync(id);
                 // Manifests could be loaded via ManifestRepository.GetByNotificationIdAsync if needed
                return NotificationDTO.ToDTO(notification);
            } catch (Exception) {
                // Log error
                return null;
            }
        }

        // ... (Other Get/Find methods using _unitOfWork.NotificationRepository) ...
        public async Task<IEnumerable<NotificationDTO>> GetNotificationsByAgentAsync(string representativeId)
        {
             try {
                var id = new Identifier(representativeId);
                var notifications = await _unitOfWork.NotificationRepository.GetByRepresentativeIdAsync(id);
                return NotificationDTO.ToDTO(notifications);
            } catch (Exception) {
                 // Log error
                return new List<NotificationDTO>();
            }
        }

        public async Task<IEnumerable<NotificationDTO>> FindNotificationsByCriteriaAsync(
            string? representativeId = null, string? organizationId = null, string? vesselIMO = null,
            NotificationStatus? status = null, DateTime? startDate = null, DateTime? endDate = null)
        {
             try {
                Identifier? repId = representativeId == null ? null : new Identifier(representativeId);
                Identifier? orgId = organizationId == null ? null : new Identifier(organizationId);
                IMO? imo = vesselIMO == null ? null : new IMO(vesselIMO);

                var notifications = await _unitOfWork.NotificationRepository.FindByCriteriaAsync(repId, orgId, imo, status, startDate, endDate);
                return NotificationDTO.ToDTO(notifications);
            } catch (Exception) {
                 // Log error
                return new List<NotificationDTO>();
            }
        }

        // --- Creation (Orchestrates Notification and Manifests) ---
        public async Task<NotificationDTO?> AddNotificationAsync(NotificationInputDTO notificationInputDTO, List<string> errorMessages)
        {
             // Optional: Use TransactionScope for extra safety, though UnitOfWork should handle it
             // using var scope = new TransactionScope(TransactionScopeAsyncFlowOption.Enabled);

            try
            {
                // 1. Generate Parent (Notification) Id
                var lastNotificationId = await _unitOfWork.NotificationRepository.GetLastNotificationIdAsync();
                string newNotificationIdValue = IdentifierUtils.GenerateNextId("VNF", lastNotificationId?.Value, "VNF0000001");

                // 2. Prepare Safety Officer data (Generate IDs - if using sequential SAF IDs)
                var safetyOfficersData = new List<Tuple<string, string, string>>();
                // var lastSafetyOfficerId = await _safetyOfficerRepository.GetLastSafetyOfficerIdAsync(); // Uncomment if using SAF IDs
                var lastSafetyOfficerId = await _unitOfWork.SafetyOfficerRepository.GetLastSafetyOfficerIdAsync(); // <-- Use UnitOfWork
                int officerCounter = 0;
                if (notificationInputDTO.CrewInfo?.SafetyOfficers != null)
                {
                    foreach (var soInput in notificationInputDTO.CrewInfo.SafetyOfficers)
                    {
                        string newOfficerIdValue = IdentifierUtils.GenerateNextId("SAF", lastSafetyOfficerId?.Value, "SAF0000001", officerCounter);
                        safetyOfficersData.Add(new Tuple<string, string, string>(newOfficerIdValue, soInput.Name, soInput.Nationality));
                        lastSafetyOfficerId = new Identifier(newOfficerIdValue);
                        officerCounter++;
                    }
                }

                // 3. Create Notification Aggregate using Factory
                Notification notification = _notificationFactory.NewNotification(
                    newNotificationIdValue,
                    notificationInputDTO.RepresentativeId,
                    notificationInputDTO.OrganizationId,
                    notificationInputDTO.VesselIMO,
                    notificationInputDTO.CargoVolume,
                    notificationInputDTO.SpecialRequirements,
                    notificationInputDTO.ExpectedArrival,
                    notificationInputDTO.ExpectedDeparture,
                    notificationInputDTO.CargoType,
                    notificationInputDTO.CrewInfo.CaptainName,
                    notificationInputDTO.CrewInfo.NumCrewMembers,
                    safetyOfficersData
                );

                // 4. Add Notification to Repository (but don't save yet)
                await _unitOfWork.NotificationRepository.Add(notification);

                // 5. Create Manifests and ManifestEntries
                var lastManifestId = await _unitOfWork.ManifestRepository.GetLastManifestIdAsync();
                var lastEntryId = await _unitOfWork.ManifestEntryRepository.GetLastManifestEntryIdAsync();
                int manifestCounter = 0;
                int globalEntryCounterOffset = 0; // To ensure MFE IDs are unique across all manifests in this transaction

                foreach (var manifestInput in notificationInputDTO.Manifests)
                {
                    // 5a. Generate Manifest Id
                    string newManifestIdValue = IdentifierUtils.GenerateNextId("CMF", lastManifestId?.Value, "CMF0000001", manifestCounter);

                    // 5b. Create Manifest Aggregate using Factory (Pass Notification ID)
                    Manifest manifest = _manifestFactory.NewManifest(
                        newManifestIdValue,
                        newNotificationIdValue, // <-- Link to the Notification
                        manifestInput.Description,
                        manifestInput.OperationType
                    );

                    int entryCounter = 0;
                    foreach (var entryInput in manifestInput.ManifestEntries)
                    {
                        // 5c. Generate ManifestEntry Id
                        string newEntryIdValue = IdentifierUtils.GenerateNextId("MFE", lastEntryId?.Value, "MFE0000001", globalEntryCounterOffset + entryCounter);

                        // 5d. Create ManifestEntry using Factory (Pass Manifest ID)
                        ManifestEntry newEntry = _manifestEntryFactory.NewManifestEntry(
                            newEntryIdValue,
                            newManifestIdValue, // <-- Link to the Manifest
                            entryInput.Description,
                            entryInput.ContainerISO,
                            entryInput.CargoType,
                            entryInput.Bay,
                            entryInput.Row,
                            entryInput.Tier
                        );

                        // 5e. Add Entry to Manifest Aggregate
                        manifest.AddManifestEntry(newEntry);

                        lastEntryId = new Identifier(newEntryIdValue); // Update last used Entry ID
                        entryCounter++;
                    }

                    // 5f. Add Manifest Aggregate to Repository (don't save yet)
                    await _unitOfWork.ManifestRepository.Add(manifest);

                    lastManifestId = new Identifier(newManifestIdValue); // Update last used Manifest ID
                    manifestCounter++;
                    globalEntryCounterOffset += entryCounter; // Increment global offset
                }

                // 6. Save All Changes Transactionally using UnitOfWork
                int changes = await _unitOfWork.CompleteAsync();
                if (changes == 0 && (1 + notificationInputDTO.Manifests.Count) > 0) // Expecting Notification + N Manifests
                {
                     // This might indicate an issue if we expected saves but none occurred.
                     // Could be benign if no actual changes were detected by EF Core,
                     // but worth logging a warning if entities were added.
                     errorMessages.Add("Warning: No changes were saved to the database.");
                     // Consider not returning the DTO if save failed/did nothing
                     // return null;
                }

                // Optional: Complete the transaction scope if used
                // scope.Complete();

                // 7. Convert saved Notification to DTO and return
                // We return only NotificationDTO. Manifests can be fetched separately if needed.
                return NotificationDTO.ToDTO(notification);
            }
            catch (Exception ex)
            {
                // Catches validation errors or database errors
                errorMessages.Add($"Failed to add notification and manifests: {ex.Message}");
                // Log the full exception ex
                return null;
            }
        }

        // --- State Transitions (No changes needed here for now) ---
        // ... (SubmitNotificationAsync, WithdrawNotificationAsync, ApproveNotificationAsync, RejectNotificationAsync methods remain the same, using _unitOfWork) ...

        public async Task<NotificationDTO?> SubmitNotificationAsync(string notificationId, List<string> errorMessages)
        {
            try
            {
                var notifId = new Identifier(notificationId);
                var notification = await _unitOfWork.NotificationRepository.GetByIdAsync(notifId);
                if (notification == null) { errorMessages.Add("Notification not found."); return null; }

                // notification.Submit(); // Assuming a Submit method exists in Domain
                // For now, let's just change status directly (less ideal DDD)
                typeof(Notification).GetProperty("Status")?.SetValue(notification, NotificationStatus.SUBMITTED);


                var updatedNotification = await _unitOfWork.NotificationRepository.Update(notification, errorMessages);
                 if (updatedNotification != null) await _unitOfWork.CompleteAsync(); // Save changes after update
                return updatedNotification == null ? null : NotificationDTO.ToDTO(updatedNotification);
            }
            catch(Exception ex) { errorMessages.Add(ex.Message); return null; }
        }

        public async Task<NotificationDTO?> WithdrawNotificationAsync(string notificationId, List<string> errorMessages)
        {
             try
            {
                var notifId = new Identifier(notificationId);
                var notification = await _unitOfWork.NotificationRepository.GetByIdAsync(notifId);
                if (notification == null) { errorMessages.Add("Notification not found."); return null; }

                // notification.Withdraw(); // Assuming a Withdraw method exists in Domain
                 typeof(Notification).GetProperty("Status")?.SetValue(notification, NotificationStatus.WITHDRAWN);

                var updatedNotification = await _unitOfWork.NotificationRepository.Update(notification, errorMessages);
                 if (updatedNotification != null) await _unitOfWork.CompleteAsync();
                return updatedNotification == null ? null : NotificationDTO.ToDTO(updatedNotification);
            }
            catch(Exception ex) { errorMessages.Add(ex.Message); return null; }
        }

        public async Task<NotificationDTO?> ApproveNotificationAsync(string notificationId, string officerId, string assignedDockId, List<string> errorMessages)
        {
              try
            {
                var notifId = new Identifier(notificationId);
                var officerIdentifier = new Identifier(officerId);
                var dockIdentifier = new Identifier(assignedDockId);
                var notification = await _unitOfWork.NotificationRepository.GetByIdAsync(notifId);

                if (notification == null) { errorMessages.Add("Notification not found."); return null; }

                // notification.Approve(dockIdentifier, officerIdentifier); // Assuming Approve method
                 typeof(Notification).GetProperty("Status")?.SetValue(notification, NotificationStatus.APPROVED);
                 typeof(Notification).GetProperty("AssignedDock")?.SetValue(notification, dockIdentifier);
                 // TODO: Add Decision Log Entry logic here if not in domain method

                var updatedNotification = await _unitOfWork.NotificationRepository.Update(notification, errorMessages);
                 if (updatedNotification != null) await _unitOfWork.CompleteAsync();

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
                var notification = await _unitOfWork.NotificationRepository.GetByIdAsync(notifId);

                if (notification == null) { errorMessages.Add("Notification not found."); return null; }

                // notification.Reject(reason, officerIdentifier); // Assuming Reject method
                 typeof(Notification).GetProperty("Status")?.SetValue(notification, NotificationStatus.REJECTED);
                 typeof(Notification).GetProperty("RejectionReason")?.SetValue(notification, reason);
                 // TODO: Add Decision Log Entry logic here if not in domain method

                var updatedNotification = await _unitOfWork.NotificationRepository.Update(notification, errorMessages);
                 if (updatedNotification != null) await _unitOfWork.CompleteAsync();

                return updatedNotification == null ? null : NotificationDTO.ToDTO(updatedNotification);
            }
            catch (Exception ex)
            {
                errorMessages.Add(ex.Message);
                return null;
            }
        }
        // --- Update ---
        // TODO: Implement update method if needed
    }
}