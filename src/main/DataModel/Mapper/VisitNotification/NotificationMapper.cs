using System;
using System.Collections.Generic;
using System.Linq;
using DataModel.Model.VisitNotification;
using DataModel.Model.CargoManifest; // // For ManifestDataModel
using Domain.Factory.VisitNotification; // // For INotificationFactory
using Domain.Factory.CargoManifest; // // For IManifestFactory (needed by ManifestMapper)
using Domain.Model.VisitNotification;
using Domain.Model.Shared;
using Domain.Model.Vessel;
using Domain.Model.CargoManifest;
using DataModel.Mapper.CargoManifest; // // For ManifestMapper

namespace DataModel.Mapper.VisitNotification
{
    // // Mapper responsible for converting between Notification (Domain Aggregate)
    // // and NotificationDataModel (Persistence).
    // // Follows the structure of ColaboratorMapper
    public class NotificationMapper
    {
        private readonly INotificationFactory _notificationFactory;
        private readonly SafetyOfficerMapper _safetyOfficerMapper;
        private readonly DecisionLogEntryMapper _decisionLogMapper;
        private readonly ManifestMapper _manifestMapper; // // Use the existing ManifestMapper

        // // Constructor injecting the main factory and creating/injecting helper mappers.
        public NotificationMapper(
            INotificationFactory notificationFactory,
            IManifestFactory manifestFactory,         // // Needed for ManifestMapper
            IManifestEntryFactory manifestEntryFactory // // Needed for ManifestMapper
            )
        {
            _notificationFactory = notificationFactory ?? throw new ArgumentNullException(nameof(notificationFactory));
            _safetyOfficerMapper = new SafetyOfficerMapper(); // // Can be instantiated directly
            _decisionLogMapper = new DecisionLogEntryMapper(); // // Can be instantiated directly

            // // ManifestMapper requires factories
            var entryMapper = new ManifestEntryMapper(manifestEntryFactory);
            _manifestMapper = new ManifestMapper(manifestFactory, entryMapper);
        }

        // // Converts a NotificationDataModel (persistence) to a Notification (domain aggregate).
        public Notification ToDomain(NotificationDataModel dm)
        {
            if (dm == null) return null;

            // // 1. Reconstruct simple Value Objects from flattened data
            Identifier representativeId = new Identifier(dm.RepresentativeId);
            Identifier organizationId = new Identifier(dm.OrganizationId);
            IMO vesselIMO = new IMO(dm.VesselIMO);
            Identifier? assignedDock = dm.AssignedDock != null ? new Identifier(dm.AssignedDock) : null;

            // // 2. Reconstruct complex Value Objects using helper mappers
            IEnumerable<SafetyOfficer> safetyOfficers = _safetyOfficerMapper.ToDomain(dm.SafetyOfficers);
            CrewInformation crewInfo = new CrewInformation(dm.CaptainName, dm.NumCrewMembers, safetyOfficers);

            IEnumerable<DecisionLogEntry> decisionLog = _decisionLogMapper.ToDomain(dm.DecisionLog);

            // // 3. Reconstruct associated Manifest aggregates using ManifestMapper
            IEnumerable<Manifest> manifests = _manifestMapper.ToDomain(dm.Manifests);

            // // 4. Use the Factory to create the aggregate root
            // // We pass primitives and reconstructed VOs/Aggregates.
            // // Note: We don't use the factory method directly as it expects primitives for VOs.
            // // We reconstruct the aggregate state after creation. This is a common pattern.

            // // Create a minimal Notification instance (requires adjusting factory/constructor or using reflection/private constructor)
            // // Simplest approach: Use factory with minimal data then set properties.
            // // Let's assume a simplified factory call or direct construction for mapping purposes.
            // // Ideally, the factory would handle reconstruction, but that requires more complex parameters.

            // // ---- Reconstruction Approach (Bypassing Factory complexity for mapping) ----
            // // Create VOs needed by constructor
            var initialSafetyOfficerData = safetyOfficers.Select(so => Tuple.Create(so.Name, so.CertificationNumber));

             // Call the factory with required data for construction validation
             // Use placeholder manifests initially, then replace with reconstructed ones.
             Notification notification = _notificationFactory.NewNotification(
                 dm.Id,
                 dm.RepresentativeId,
                 dm.OrganizationId,
                 dm.VesselIMO,
                 dm.CargoVolume,
                 dm.SpecialRequirements,
                 dm.ExpectedArrival,
                 dm.ExpectedDeparture,
                 dm.CargoType,
                 dm.CaptainName,
                 dm.NumCrewMembers,
                 initialSafetyOfficerData,
                 null // // Pass null manifests initially
             );

             // // Manually set properties that weren't part of initial construction
             // // (Requires internal setters or reflection if properties are private set)
             // // For simplicity, assume properties have internal/public setters for mapping:

             // // Set Status and decision details
             typeof(Notification).GetProperty(nameof(Notification.Status))?.SetValue(notification, dm.Status);
             typeof(Notification).GetProperty(nameof(Notification.AssignedDock))?.SetValue(notification, assignedDock);
             typeof(Notification).GetProperty(nameof(Notification.RejectionReason))?.SetValue(notification, dm.RejectionReason);

             // // Clear and add reconstructed manifests (if Notification allows clearing/adding post-construction)
             var manifestList = (List<Manifest>)typeof(Notification).GetField("_manifests", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance)?.GetValue(notification);
             manifestList?.Clear();
             manifestList?.AddRange(manifests);

             // // Clear and add reconstructed decision log
             var logList = (List<DecisionLogEntry>)typeof(Notification).GetField("_decisionLog", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance)?.GetValue(notification);
             logList?.Clear();
             logList?.AddRange(decisionLog);
            // // ---- End Reconstruction Approach ----


            return notification;
        }

        // // Converts an enumerable of DataModels to a list of Domain aggregates.
        public IEnumerable<Notification> ToDomain(IEnumerable<NotificationDataModel> dms)
        {
            return dms?.Select(ToDomain).ToList() ?? new List<Notification>();
        }

        // // Converts a Notification (domain aggregate) to a NotificationDataModel (persistence).
        public NotificationDataModel ToDataModel(Notification domain)
        {
            if (domain == null) return null;
            // // Uses the DataModel's constructor, which handles mapping children
            return new NotificationDataModel(domain);
        }

        // // Updates an existing DataModel object from a Domain object.
        // // (Following the template from ColaboratorMapper)
        public bool UpdateDataModel(NotificationDataModel dataModel, Notification domain)
        {
            // // Update simple properties of the root
            dataModel.CargoVolume = domain.CargoVolume;
            dataModel.SpecialRequirements = domain.SpecialRequirements;
            dataModel.ExpectedArrival = domain.ExpectedArrival;
            dataModel.ExpectedDeparture = domain.ExpectedDeparture;
            dataModel.CargoType = domain.CargoType;
            dataModel.Status = domain.Status;
            dataModel.AssignedDock = domain.AssignedDock?.Value;
            dataModel.RejectionReason = domain.RejectionReason;

            // // Update flattened Crew Info
            dataModel.CaptainName = domain.CrewInfo.CaptainName;
            dataModel.NumCrewMembers = domain.CrewInfo.NumCrewMembers;

            // // Complex collections (SafetyOfficers, DecisionLog, Manifests)
            // // require more complex logic (detect adds/removes/updates)
            // // typically handled by the DbContext change tracker when loading
            // // the aggregate, modifying it, and saving changes.
            // // This mapper method primarily focuses on updating the root's simple fields.
             // // Example: Updating Safety Officers (requires careful handling in Repository/UoW)
             // dataModel.SafetyOfficers = domain.CrewInfo.SafetyOfficers
             //     .Select(so => _safetyOfficerMapper.ToDataModel(so, dataModel.Id))
             //     .ToList(); // // EF Core might need help tracking changes in owned entities/related tables.

            return true;
        }
    }
}