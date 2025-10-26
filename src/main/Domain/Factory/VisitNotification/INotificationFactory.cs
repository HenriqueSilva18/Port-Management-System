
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
        Notification NewNotification(
            string idValue,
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
            
            IEnumerable<Tuple<string, string, string>>? safetyOfficersData
        );
    }
}