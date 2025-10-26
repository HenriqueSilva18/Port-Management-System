// src/main/Domain/Factory/VisitNotification/NotificationFactory.cs
using System;
using System.Collections.Generic;
using System.Linq;
using Domain.Model.VisitNotification;
using Domain.Model.CargoManifest;
using Domain.Model.Vessel;
using Domain.Model.Shared;

namespace Domain.Factory.VisitNotification
{
    // Concrete implementation of the INotificationFactory.
    public class NotificationFactory : INotificationFactory
    {
        public NotificationFactory()
        {
        }

        // Creates a new Notification aggregate instance.
        public Notification NewNotification(
            string idValue,
            string representativeCitizenIdValue,
            string organizationIdValue,
            string vesselIMOValue,
            int cargoVolume,
            string specialRequirements,
            DateTime expectedArrival,
            DateTime expectedDeparture,
            CargoType cargoType,
            string captainName,
            int numCrewMembers,
            IEnumerable<Tuple<string, string, string>>? safetyOfficersData) // <-- Updated signature
        {
            // 1. Create simple Value Objects and Identifiers
            Identifier id = new Identifier(idValue); // Assumes "VNF..."
            CitizenId representativeId = new CitizenId(representativeCitizenIdValue);
            Identifier organizationId = new Identifier(organizationIdValue);
            IMO vesselIMO = new IMO(vesselIMOValue); // Assumes IMO VO exists

            // 2. Create complex Value Objects (CrewInformation needs SafetyOfficers)
            
            // 2a. Build the list of SafetyOfficer VOs
            List<SafetyOfficer> safetyOfficers = new List<SafetyOfficer>();
            if (safetyOfficersData != null)
            {
                foreach (var officerData in safetyOfficersData)
                {
                    // Construct the Identifier for the officer
                    CitizenId officerId = new CitizenId(officerData.Item1);
                    
                    // Construct each SafetyOfficer VO
                    safetyOfficers.Add(new SafetyOfficer(
                        officerId, 
                        officerData.Item2, // Name
                        officerData.Item3  // Nationality
                    ));
                }
            }
            
            // 2b. Construct the CrewInformation VO
            CrewInformation crewInfo = new CrewInformation(captainName, numCrewMembers, safetyOfficers);

            // 3. Create the Aggregate Root
            // We pass the VOs to the constructor, which will
            // perform the final validation (like the HAZMAT rule).
            return new Notification(
                id,
                representativeId,
                organizationId,
                vesselIMO,
                cargoVolume,
                specialRequirements,
                expectedArrival,
                expectedDeparture,
                cargoType,
                crewInfo
            );
        }
    }
}