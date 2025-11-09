using System;
using System.Collections.Generic;
using System.Linq;
using DataModel.Model.VisitNotification;
using Domain.Factory.VisitNotification; // For INotificationFactory
using Domain.Model.VisitNotification;
using Domain.Model.Shared;
using Domain.Model.Vessel;
using Domain.Model.CargoManifest;

namespace DataModel.Mapper.VisitNotification
{
    // Mapper responsible for converting between Notification (Domain Aggregate)
    // and NotificationDataModel (Persistence).
    public class NotificationMapper
    {
        private readonly INotificationFactory _notificationFactory;
        private readonly SafetyOfficerMapper _safetyOfficerMapper;
        private readonly DecisionLogEntryMapper _decisionLogMapper;

        public NotificationMapper(INotificationFactory notificationFactory)
        {
            _notificationFactory = notificationFactory ?? throw new ArgumentNullException(nameof(notificationFactory));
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
            );
            
             typeof(Notification).GetProperty("Status")?.SetValue(notification, dm.Status);

            if (!string.IsNullOrEmpty(dm.AssignedDock))
            {
                 typeof(Notification).GetProperty("AssignedDock")?.SetValue(notification, new Identifier(dm.AssignedDock));
            }
             if (!string.IsNullOrEmpty(dm.RejectionReason))
             {
                 typeof(Notification).GetProperty("RejectionReason")?.SetValue(notification, dm.RejectionReason);
             }
             
             var decisionLogList = (List<DecisionLogEntry>)typeof(Notification).GetField("_decisionLog", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance)?.GetValue(notification);
             if (decisionLogList != null)
             {
                 decisionLogList.Clear();
                 decisionLogList.AddRange(decisionLog);
             }


            return notification;
        }

        // Converts an enumerable of DataModels to a list of Domain aggregates.
        public IEnumerable<Notification> ToDomain(IEnumerable<NotificationDataModel> dms)
        {
            return dms?.Select(ToDomain).ToList() ?? new List<Notification>();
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
            dataModel.CaptainName = domain.CrewInfo.CaptainName;
            dataModel.NumCrewMembers = domain.CrewInfo.NumCrewMembers;
            
            // --- 2. ADD THIS: Manually synchronize the SafetyOfficers collection ---

            // Get IDs of officers already in the database for this notification
            var existingOfficerIds = dataModel.SafetyOfficers
                .Select(so => so.Id)
                .ToHashSet();

            // Get IDs of officers from the updated domain model
            var domainOfficerIds = domain.CrewInfo.SafetyOfficers
                .Select(so => so.Id.Value)
                .ToHashSet();

            // Find officers to REMOVE from the database
            // (They exist in the DB but not in the new domain model)
            var officersToRemove = dataModel.SafetyOfficers
                .Where(so_dm => !domainOfficerIds.Contains(so_dm.Id))
                .ToList();
    
            foreach (var officerDM in officersToRemove)
            {
                dataModel.SafetyOfficers.Remove(officerDM);
                // When SaveChanges is called, EF Core will see this removal and delete the record.
            }

            // Find officers to ADD to the database
            // (They exist in the domain model but not in the database yet)
            var officersToAdd = domain.CrewInfo.SafetyOfficers
                .Where(so_domain => !existingOfficerIds.Contains(so_domain.Id.Value));
    
            foreach (var officerDomain in officersToAdd)
            {
                // Use the mapper, passing the required notificationId (dataModel.Id)
                // This mapper also requires 2 arguments!
                var officerDM = _safetyOfficerMapper.ToDataModel(officerDomain, dataModel.Id);
                dataModel.SafetyOfficers.Add(officerDM);
                // EF Core will see this addition and insert the record.
            }

            return true;
        }
    }
}