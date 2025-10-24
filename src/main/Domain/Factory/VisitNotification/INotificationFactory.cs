using System;
using System.Collections.Generic;
using Domain.Model.VisitNotification;
using Domain.Model.CargoManifest;
using Domain.Model.Vessel;
using Domain.Model.Shared;

namespace Domain.Factory.VisitNotification
{
    // // Interface for the Notification factory.
    // // Defines the contract for creating a new Notification aggregate root.
    public interface INotificationFactory
    {
        // // Creates a new Notification aggregate instance.
        // // Note: Assumes the 'idValue' for the Notification itself is generated externally (e.g., in the service).
        Notification NewNotification(
            string idValue,             // // The pre-generated ID for this Notification
            string representativeIdValue,
            string organizationIdValue,
            string vesselIMOValue,
            int cargoVolume,
            string specialRequirements,
            DateTime expectedArrival,
            DateTime expectedDeparture,
            CargoType cargoType,
            // // Parameters for CrewInformation VO
            string captainName,
            int numCrewMembers,
            // // Parameters for SafetyOfficer VOs (can be null or empty if not HAZMAT)
            IEnumerable<Tuple<string, string>>? safetyOfficersData, // // Tuple<Name, CertificationNumber>
            // // Initial manifests to add (can be null or empty)
            IEnumerable<Manifest>? initialManifests
        );
    }
}