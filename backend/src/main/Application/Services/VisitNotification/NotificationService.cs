using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using System.Transactions;

using Application.DTO.VisitNotification;
using Application.DTO.CargoManifest;
using Application.Utils;
using Domain.IRepository.ShippingAgent;

using Domain.IRepository.VisitNotification;
using Domain.IRepository.CargoManifest;
using Domain.Factory.VisitNotification;
using Domain.Factory.CargoManifest;
using Domain.Model.VisitNotification;
using Domain.Model.Shared;
using Domain.Model.Vessel;
using Domain.Model.CargoManifest;
using DataModel.UnitOfWork;
using Domain.Model.Dock;

namespace Application.Services.VisitNotification
{
    // Implementation of the INotificationService.
    public class NotificationService : INotificationService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly INotificationFactory _notificationFactory;
        private readonly IManifestFactory _manifestFactory;
        private readonly IManifestEntryFactory _manifestEntryFactory;

        public NotificationService(
            IUnitOfWork unitOfWork,
            INotificationFactory notificationFactory,
            IManifestFactory manifestFactory,
            IManifestEntryFactory manifestEntryFactory,
            ISafetyOfficerRepository safetyOfficerRepository
            )
        {
            _unitOfWork = unitOfWork ?? throw new ArgumentNullException(nameof(unitOfWork));
            _notificationFactory = notificationFactory ?? throw new ArgumentNullException(nameof(notificationFactory));
            _manifestFactory = manifestFactory ?? throw new ArgumentNullException(nameof(manifestFactory));
            _manifestEntryFactory = manifestEntryFactory ?? throw new ArgumentNullException(nameof(manifestEntryFactory));
        }

        // --- Retrieval Methods ---

        public async Task<IEnumerable<NotificationDTO>> GetAllAsync()
        {
            var notifications = await _unitOfWork.NotificationRepository.GetAllAsync();
            return NotificationDTO.ToDTO(notifications);
        }

        public async Task<NotificationDTO?> GetByIdAsync(string notificationId)
        {
            try {
                var id = new Identifier(notificationId);
                var notification = await _unitOfWork.NotificationRepository.GetByIdAsync(id);
                return NotificationDTO.ToDTO(notification);
            } catch (Exception) {
                // Log error
                return null;
            }
        }
        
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
                // Convert a string? representativeId para CitizenId?
                CitizenId? repId = representativeId == null ? null : new CitizenId(representativeId);
        
                // O resto mantém-se igual
                Identifier? orgId = organizationId == null ? null : new Identifier(organizationId);
                IMO? imo = vesselIMO == null ? null : new IMO(vesselIMO);

                // Agora o repositório recebe o tipo correto (CitizenId?)
                var notifications = await _unitOfWork.NotificationRepository.FindByCriteriaAsync(repId, orgId, imo, status, startDate, endDate);
                return NotificationDTO.ToDTO(notifications);
            } 
            catch (ArgumentException ex) // Captura erros de IDs inválidos
            {
                // Log ex
                return new List<NotificationDTO>();
            }
            catch (Exception) {
                // Log error
                return new List<NotificationDTO>();
            }
        }

        // --- Creation (Orchestrates Notification and Manifests) ---
        public async Task<NotificationDTO?> AddNotificationAsync(NotificationInputDTO notificationInputDTO, List<string> errorMessages)
        {
            try
            {
                // 1. Validar RepresentativeCitizenId
                CitizenId repCitizenId;
                try
                {
                    repCitizenId = new CitizenId(notificationInputDTO.RepresentativeCitizenId);
                }
                catch (Exception ex)
                {
                    errorMessages.Add($"Invalid Representative Citizen ID format: {ex.Message}");
                    return null;
                }
                
                var representative = await _unitOfWork.RepresentativeRepository.GetRepresentativeByIdAsync(repCitizenId);
                if (representative == null)
                {
                    errorMessages.Add($"Representative not found with Citizen ID: {notificationInputDTO.RepresentativeCitizenId}");
                    return null;
                }

                // 2. Descobrir OrganizationId
                var organization = await _unitOfWork.OrganizationRepository.FindByRepresentativeIdAsync(repCitizenId);
                if (organization == null)
                {
                    errorMessages.Add($"Representative {notificationInputDTO.RepresentativeCitizenId} is not assigned to any organization.");
                    return null;
                }
                
                string foundOrganizationIdValue = organization.Id.Value;
                
                // 3. Validar VesselIMO (Goal: Verificar se existe)
                IMO vesselIMO;
                try
                {
                    // O construtor do IMO valida o formato e o check-digit
                    vesselIMO = new IMO(notificationInputDTO.VesselIMO);
                }
                catch (Exception ex)
                {
                    errorMessages.Add($"Invalid Vessel IMO format: {ex.Message}");
                    return null;
                }
                
                bool vesselExists = await _unitOfWork.VesselRecordRepository.VesselRecordExists(vesselIMO);
                if (!vesselExists)
                {
                    errorMessages.Add($"Vessel Record not found for IMO: {notificationInputDTO.VesselIMO}");
                    return null;
                }
                
                // 1. Generate Parent (Notification) Id
                var lastNotificationId = await _unitOfWork.NotificationRepository.GetLastNotificationIdAsync();
                string newNotificationIdValue = IdentifierUtils.GenerateNextId("VNF", lastNotificationId?.Value, "VNF0000001");

                // 2. Prepare Safety Officer data
                var safetyOfficersData = new List<Tuple<string, string, string>>();
                
                if (notificationInputDTO.CrewInfo?.SafetyOfficers != null)
                {
                    foreach (var soInput in notificationInputDTO.CrewInfo.SafetyOfficers)
                    {
                        safetyOfficersData.Add(new Tuple<string, string, string>(
                            soInput.CitizenId,
                            soInput.Name, 
                            soInput.Nationality
                        ));
                    }
                }

                // 3. Create Notification Aggregate using Factory
                Notification notification = _notificationFactory.NewNotification(
                    newNotificationIdValue,
                    notificationInputDTO.RepresentativeCitizenId,
                    foundOrganizationIdValue,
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

                // 4. Add Notification to Repository
                await _unitOfWork.NotificationRepository.Add(notification);

                // 5. Create Manifests and ManifestEntries
                var lastManifestId = await _unitOfWork.ManifestRepository.GetLastManifestIdAsync();
                var lastEntryId = await _unitOfWork.ManifestEntryRepository.GetLastManifestEntryIdAsync();
                int manifestCounter = 0;
                int globalEntryCounterOffset = 0;

                foreach (var manifestInput in notificationInputDTO.Manifests)
                {
                    // 5a. Generate Manifest Id
                    string newManifestIdValue = IdentifierUtils.GenerateNextId("CMF", lastManifestId?.Value, "CMF0000001", manifestCounter);

                    // 5b. Create Manifest Aggregate using Factory
                    Manifest manifest = _manifestFactory.NewManifest(
                        newManifestIdValue,
                        newNotificationIdValue,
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
                            newManifestIdValue,
                            entryInput.Description,
                            entryInput.ContainerISO,
                            entryInput.CargoType,
                            entryInput.Bay,
                            entryInput.Row,
                            entryInput.Tier
                        );

                        // 5e. Add Entry to Manifest Aggregate
                        manifest.AddManifestEntry(newEntry);

                        lastEntryId = new Identifier(newEntryIdValue);
                        entryCounter++;
                    }

                    // 5f. Add Manifest Aggregate to Repository
                    await _unitOfWork.ManifestRepository.Add(manifest);

                    lastManifestId = new Identifier(newManifestIdValue);
                    manifestCounter++;
                    globalEntryCounterOffset += entryCounter;
                }

                // 6. Save All Changes Transactionally using UnitOfWork
                int changes = await _unitOfWork.CompleteAsync();
                if (changes == 0 && (1 + notificationInputDTO.Manifests.Count) > 0)
                {
                     errorMessages.Add("Warning: No changes were saved to the database.");
                }

                // 7. Convert saved Notification to DTO and return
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
        
        public async Task<NotificationDTO?> SubmitNotificationAsync(string notificationId, List<string> errorMessages)
        {
            try
            {
                var notifId = new Identifier(notificationId);
                var notification = await _unitOfWork.NotificationRepository.GetByIdAsync(notifId);
                if (notification == null) { errorMessages.Add("Notification not found."); return null; }
                
                if (notification.Status != NotificationStatus.IN_PROGRESS && notification.Status != NotificationStatus.REJECTED)
                {
                    // Mensagem de erro
                    errorMessages.Add($"Notification cannot be submitted because its status is '{notification.Status}'. Only 'IN_PROGRESS' or 'REJECTED' notifications can be submitted.");
                    return null;
                }
                
                typeof(Notification).GetProperty("Status")?.SetValue(notification, NotificationStatus.SUBMITTED);
                typeof(Notification).GetProperty("RejectionReason")?.SetValue(notification, null);
                 typeof(Notification).GetProperty("AssignedDock")?.SetValue(notification, null);


                var updatedNotification = await _unitOfWork.NotificationRepository.Update(notification, errorMessages);
                 if (updatedNotification != null)
                 {
                    await _unitOfWork.CompleteAsync();
                 } else {
                     return null;
                 }

                return NotificationDTO.ToDTO(updatedNotification);
            }
            catch (ArgumentException ex)
            {
                 errorMessages.Add($"Invalid Notification ID format: {ex.Message}");
                 return null;
            }
            catch(Exception ex)
            {
                errorMessages.Add($"Failed to submit notification: {ex.Message}");
                return null;
            }
        }

        public async Task<NotificationDTO?> WithdrawNotificationAsync(string notificationId, List<string> errorMessages)
        {
             try
            {
                var notifId = new Identifier(notificationId);
                var notification = await _unitOfWork.NotificationRepository.GetByIdAsync(notifId);
                if (notification == null) { errorMessages.Add("Notification not found."); return null; }
                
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
            // --- 1. Validação de IDs ---
            Identifier notifId;
            CitizenId officerCitizenId;
            Identifier dockIdentifier;
            try
            {
                 notifId = new Identifier(notificationId);
                 officerCitizenId = new CitizenId(officerId);
                 dockIdentifier = new Identifier(assignedDockId);
            }
             catch (ArgumentException ex)
            {
                 errorMessages.Add($"Invalid ID format provided: {ex.Message}");
                 return null;
            }

            // --- 2. Obter Agregado da Notificação ---
            var notification = await _unitOfWork.NotificationRepository.GetByIdAsync(notifId);

            if (notification == null)
            {
                errorMessages.Add("Notification not found.");
                return null;
            }

            // --- 3. Validar Estado da Notificação ---
            if (notification.Status != NotificationStatus.SUBMITTED)
            {
                errorMessages.Add($"Notification cannot be approved because its status is '{notification.Status.ToString()}'. Only 'SUBMITTED' notifications can be approved.");
                return null;
            }

            // --- 4. INÍCIO DA VALIDAÇÃO ---

            // 4a. Verificar se a Doca existe
            var dock = await _unitOfWork.DockRepository.GetByIdAsync(dockIdentifier);
            if (dock == null)
            {
                errorMessages.Add($"Dock '{assignedDockId}' not found.");
                return null;
            }

            // 4b. Obter o VesselRecord
            var vesselRecord = await _unitOfWork.VesselRecordRepository.GetVesselRecordByImoAsync(notification.VesselIMO);
            if (vesselRecord == null)
            {
                errorMessages.Add($"Vessel with IMO '{notification.VesselIMO.Value}' not found in records.");
                return null;
            }
            
            // 4c. Verificar se o Vessel tem um VesselType
            if (vesselRecord.VesselType == null)
            {
                    errorMessages.Add($"Vessel with IMO '{notification.VesselIMO.Value}' does not have a VesselType assigned.");
                    return null;
            }

            // 4d. Verificar se o VesselType é permitido na Doca
            var allowedTypes = dock.GetAllowedVesselTypes();
            var vesselType = vesselRecord.VesselType;
            
            var vesselTypeName = vesselType.GetName();
            if (!allowedTypes.Any(at => at.GetName() == vesselTypeName))
            {
                errorMessages.Add($"Vessel type '{vesselTypeName}' is not allowed at dock '{dock.GetName()}'.");
                return null;
            }

            // --- 5. Lógica de Domínio ---
            var decision = new DecisionLogEntry(
                DateTime.UtcNow,
                officerCitizenId,
                NotificationStatus.APPROVED,
                $"Assigned Dock: {dockIdentifier.Value}"
            );

            var decisionLogList = (List<DecisionLogEntry>)typeof(Notification).GetField("_decisionLog", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance)?.GetValue(notification);
            if (decisionLogList == null)
            {
                 errorMessages.Add("Internal error: Decision log could not be accessed.");
                 return null;
            }
            decisionLogList.Add(decision);

            // --- 6. Atualizar Estado do Agregado ---
            typeof(Notification).GetProperty("Status")?.SetValue(notification, NotificationStatus.APPROVED);
            typeof(Notification).GetProperty("AssignedDock")?.SetValue(notification, dockIdentifier);
            typeof(Notification).GetProperty("RejectionReason")?.SetValue(notification, null);


            // --- 7. Persistência ---
            var updatedNotification = await _unitOfWork.NotificationRepository.Update(notification, errorMessages);
             if (updatedNotification != null)
             {
                await _unitOfWork.CompleteAsync();
             }
             else { return null; }

            return NotificationDTO.ToDTO(updatedNotification);
        }
        catch (Exception ex)
        {
            errorMessages.Add($"Failed to approve notification: {ex.Message}");
            return null;
        }
    }

        public async Task<NotificationDTO?> RejectNotificationAsync(string notificationId, string officerId, string reason, List<string> errorMessages)
        {
             try
            {
                Identifier notifId;
                CitizenId officerCitizenId;
                 try
                 {
                    notifId = new Identifier(notificationId);
                    officerCitizenId = new CitizenId(officerId);
                 }
                  catch (ArgumentException ex)
                 {
                     errorMessages.Add($"Invalid ID format provided: {ex.Message}");
                     return null;
                 }

                var notification = await _unitOfWork.NotificationRepository.GetByIdAsync(notifId);

                if (notification == null)
                {
                    errorMessages.Add("Notification not found.");
                    return null;
                }
                
                if (notification.Status != NotificationStatus.SUBMITTED)
                {
                    errorMessages.Add($"Notification cannot be rejected because its status is '{notification.Status.ToString()}'. Only 'SUBMITTED' notifications can be rejected.");
                    return null;
                }

                if (string.IsNullOrWhiteSpace(reason))
                {
                    errorMessages.Add("A reason must be provided for rejection.");
                    return null;
                }

                // --- Domain Logic ---
                var decision = new DecisionLogEntry(
                    DateTime.UtcNow,
                    officerCitizenId,
                    NotificationStatus.REJECTED,
                    reason
                );

                 var decisionLogList = (List<DecisionLogEntry>)typeof(Notification).GetField("_decisionLog", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance)?.GetValue(notification);
                 if (decisionLogList == null) {
                      errorMessages.Add("Internal error: Decision log could not be accessed.");
                      return null;
                 }
                decisionLogList.Add(decision);

                 typeof(Notification).GetProperty("Status")?.SetValue(notification, NotificationStatus.REJECTED);
                 typeof(Notification).GetProperty("RejectionReason")?.SetValue(notification, reason);
                 typeof(Notification).GetProperty("AssignedDock")?.SetValue(notification, null);


                 // --- Persistence ---
                var updatedNotification = await _unitOfWork.NotificationRepository.Update(notification, errorMessages);
                 if (updatedNotification != null)
                 {
                    await _unitOfWork.CompleteAsync();
                 }
                 else { return null; }

                return NotificationDTO.ToDTO(updatedNotification);
            }
            catch (Exception ex)
            {
                errorMessages.Add($"Failed to reject notification: {ex.Message}");
                return null;
            }
        }
        
        
        public async Task<NotificationDTO?> UpdateNotificationAsync(string notificationId, NotificationUpdateDTO updateDto, List<string> errorMessages)
        {
             try
            {
                var id = new Identifier(notificationId);
                var notification = await _unitOfWork.NotificationRepository.GetByIdAsync(id); // Assumindo que carrega CrewInfo/SafetyOfficers

                if (notification == null) { /* ... not found ... */ return null; }
                if (notification.Status != NotificationStatus.IN_PROGRESS) { /* ... invalid status ... */ return null; }

                // 1. Validar e preparar a nova lista de VOs a partir do DTO
                var desiredSafetyOfficers = new List<SafetyOfficer>();
                 if (updateDto.CrewInfo?.SafetyOfficers != null)
                {
                    foreach (var soInput in updateDto.CrewInfo.SafetyOfficers)
                    {
                        try {
                            var officerId = new CitizenId(soInput.CitizenId);
                             if (soInput.Nationality?.Length != 3) {
                                 errorMessages.Add($"Invalid nationality format for Safety Officer {soInput.Name}. Must be 3 letters.");
                                 return null;
                             }
                            desiredSafetyOfficers.Add(new SafetyOfficer(officerId, soInput.Name, soInput.Nationality));
                        } catch (ArgumentException ex) {
                             errorMessages.Add($"Invalid data for Safety Officer: {ex.Message}");
                             return null;
                        }
                    }
                }


                // 2. Criar o novo CrewInformation VO **completo**
                CrewInformation newCrewInfo;
                try {
                     newCrewInfo = new CrewInformation(
                         updateDto.CrewInfo.CaptainName,
                         updateDto.CrewInfo.NumCrewMembers,
                         desiredSafetyOfficers
                     );
                } catch (ArgumentException ex) { /* ... invalid crew info ... */ return null; }

                 // 3. Revalidar regras de negócio com os novos dados
                 if (updateDto.ExpectedArrival >= updateDto.ExpectedDeparture) { /* ... invalid dates ... */ return null; }
                 if (!newCrewInfo.IsValidForCargoType(updateDto.CargoType)) { /* ... invalid crew for cargo ... */ return null; }

                 
                 try {
                    // Atualiza propriedades simples da Notificação
                    typeof(Notification).GetProperty("CargoVolume")?.SetValue(notification, updateDto.CargoVolume);
                    typeof(Notification).GetProperty("SpecialRequirements")?.SetValue(notification, updateDto.SpecialRequirements ?? string.Empty);
                    typeof(Notification).GetProperty("ExpectedArrival")?.SetValue(notification, updateDto.ExpectedArrival);
                    typeof(Notification).GetProperty("ExpectedDeparture")?.SetValue(notification, updateDto.ExpectedDeparture);
                    typeof(Notification).GetProperty("CargoType")?.SetValue(notification, updateDto.CargoType);
                    typeof(Notification).GetProperty("CrewInfo")?.SetValue(notification, newCrewInfo);

                 } catch (Exception ex) {
                      errorMessages.Add($"Internal error updating notification properties: {ex.Message}");
                      return null;
                 }


                // 5. Persistir as Alterações (O Repositório vai sincronizar)
                var updatedNotification = await _unitOfWork.NotificationRepository.Update(notification, errorMessages);
                if (updatedNotification == null) { return null; }

                await _unitOfWork.CompleteAsync();

                return NotificationDTO.ToDTO(updatedNotification);
            
            }
            catch (ArgumentException ex)
            {
                 errorMessages.Add($"Invalid input data: {ex.Message}");
                 return null;
            }
            catch (Exception ex)
            {
                errorMessages.Add($"Failed to update notification: {ex.Message}");
                return null;
            }
        }
    }
}