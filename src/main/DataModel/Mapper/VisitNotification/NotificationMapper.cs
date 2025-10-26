using System;
using System.Collections.Generic;
using System.Linq;
using DataModel.Model.VisitNotification;
using Domain.Factory.VisitNotification; // For INotificationFactory
using Domain.Model.VisitNotification;
using Domain.Model.Shared;
using Domain.Model.Vessel;
using Domain.Model.CargoManifest;
// No longer need any Manifest mappers or factories

namespace DataModel.Mapper.VisitNotification
{
    // Mapper responsible for converting between Notification (Domain Aggregate)
    // and NotificationDataModel (Persistence).
    public class NotificationMapper
    {
        private readonly INotificationFactory _notificationFactory;
        private readonly SafetyOfficerMapper _safetyOfficerMapper;
        private readonly DecisionLogEntryMapper _decisionLogMapper;
        // The ManifestMapper dependency has been REMOVED.

        // CORRIGIDO: Constructor injecting the main factory and creating helper mappers.
        // Removidas as dependências de ManifestFactory e ManifestEntryFactory
        public NotificationMapper(INotificationFactory notificationFactory)
        {
            _notificationFactory = notificationFactory ?? throw new ArgumentNullException(nameof(notificationFactory));

            // These mappers are simple and can be instantiated here.
            _safetyOfficerMapper = new SafetyOfficerMapper();
            _decisionLogMapper = new DecisionLogEntryMapper();
        }

        // Converts a NotificationDataModel (persistence) to a Notification (domain aggregate).
        public Notification ToDomain(NotificationDataModel dm)
        {
            if (dm == null) return null;

            // 1. Map child VOs first
            IEnumerable<SafetyOfficer> safetyOfficers = _safetyOfficerMapper.ToDomain(dm.SafetyOfficers);
            IEnumerable<DecisionLogEntry> decisionLog = _decisionLogMapper.ToDomain(dm.DecisionLog);

            // 2. Create the data tuples for the factory
            // Tuple<IdValue, Name, Nationality>
            var safetyOfficersData = safetyOfficers
                .Select(so => new Tuple<string, string, string>(so.Id.Value, so.Name, so.Nationality))
                .ToList();

            // 3. Create the aggregate root using the factory
            // This reconstructs the aggregate and its VOs using the creation constructor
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
                safetyOfficersData
                // No manifests are passed to the constructor
            );

            // --- 4. CORRIGIDO: Manually restore non-creation properties ---
            // Assumes the domain Notification class has internal setters or methods
            // to set Status, AssignedDock, RejectionReason, and add DecisionLog entries.
            // If not, you MUST modify the Notification domain class.

            // Example using hypothetical internal setters/methods:
            // (Replace with your actual domain class implementation)

             // notification.SetStatusInternal(dm.Status); // Example method
             typeof(Notification).GetProperty("Status")?.SetValue(notification, dm.Status); // Reflection example if setter is private/internal

            if (!string.IsNullOrEmpty(dm.AssignedDock))
            {
                 // notification.AssignDockInternal(new Identifier(dm.AssignedDock)); // Example method
                 typeof(Notification).GetProperty("AssignedDock")?.SetValue(notification, new Identifier(dm.AssignedDock)); // Reflection example
            }
             if (!string.IsNullOrEmpty(dm.RejectionReason))
             {
                 // notification.SetRejectionReasonInternal(dm.RejectionReason); // Example method
                 typeof(Notification).GetProperty("RejectionReason")?.SetValue(notification, dm.RejectionReason); // Reflection example
             }

            // Restore Decision Log - assumes an internal method AddDecisionLogEntryInternal exists
             var decisionLogList = (List<DecisionLogEntry>)typeof(Notification).GetField("_decisionLog", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance)?.GetValue(notification);
             if (decisionLogList != null)
             {
                 decisionLogList.Clear(); // Clear any potential default entries
                 decisionLogList.AddRange(decisionLog); // Add the loaded entries
             }


            return notification;
        }

        // Converts an enumerable of DataModels to a list of Domain aggregates.
        public IEnumerable<Notification> ToDomain(IEnumerable<NotificationDataModel> dms)
        {
            return dms?.Select(ToDomain).ToList() ?? new List<Notification>(); // Return empty list if null
        }

        // Converts a Notification (domain aggregate) to a NotificationDataModel (persistence).
        public NotificationDataModel ToDataModel(Notification domain)
        {
            if (domain == null) return null;

            // Uses the DataModel's constructor, which also maps children VOs
            return new NotificationDataModel(domain);
        }

        // Updates an existing DataModel object from a Domain object.
        public bool UpdateDataModel(NotificationDataModel dataModel, Notification domain)
        {
            // Update simple properties of the root
            dataModel.RepresentativeId = domain.RepresentativeId.Value;
            dataModel.OrganizationId = domain.OrganizationId.Value;
            dataModel.VesselIMO = domain.VesselIMO.Value;
            dataModel.CargoVolume = domain.CargoVolume;
            dataModel.SpecialRequirements = domain.SpecialRequirements;
            dataModel.ExpectedArrival = domain.ExpectedArrival;
            dataModel.ExpectedDeparture = domain.ExpectedDeparture;
            dataModel.CargoType = domain.CargoType;
            dataModel.Status = domain.Status;
            dataModel.AssignedDock = domain.AssignedDock?.Value;
            dataModel.RejectionReason = domain.RejectionReason;

            // Update flattened Crew Info
            dataModel.CaptainName = domain.CrewInfo.CaptainName;
            dataModel.NumCrewMembers = domain.CrewInfo.NumCrewMembers;

            // NOTE: Updating child collections (SafetyOfficers, DecisionLog)
            // is handled in the Repository.Update method.

            return true;
        }
    }
}