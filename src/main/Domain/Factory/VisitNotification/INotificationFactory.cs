// src/main/Domain/Factory/VisitNotification/INotificationFactory.cs
using System;
using System.Collections.Generic;
using Domain.Model.VisitNotification;
using Domain.Model.CargoManifest;

namespace Domain.Factory.VisitNotification
{
    // Interface for the Notification factory.
    // Defines the contract for creating a new Notification aggregate root.
    public interface INotificationFactory
    {
        // Creates a new Notification aggregate instance.
        // It takes primitives and data for VOs, constructs them,
        // and passes them to the aggregate root's constructor for validation.
        Notification NewNotification(
            string idValue,             // The pre-generated ID (e.g., "VNF0000001")
            string representativeIdValue,
            string organizationIdValue,
            string vesselIMOValue,
            int cargoVolume,
            string specialRequirements,
            DateTime expectedArrival,
            DateTime expectedDeparture,
            CargoType cargoType,
            
            // Parameters for CrewInformation VO
            string captainName,
            int numCrewMembers,
            
            // Parameters for SafetyOfficer VOs (can be null or empty if not HAZMAT)
            // The Tuple contains (IdValue, Name, Nationality)
            IEnumerable<Tuple<string, string, string>>? safetyOfficersData
        );
    }
}