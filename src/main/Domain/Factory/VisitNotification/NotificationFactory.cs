using System;
using System.Collections.Generic;
using System.Linq;
using Domain.Model.VisitNotification;
using Domain.Model.CargoManifest;
using Domain.Model.Vessel;
using Domain.Model.Shared;
using Domain.Factory.CargoManifest;

namespace Domain.Factory.VisitNotification
{
    // // Concrete implementation of the INotificationFactory.
    // // Follows the structure of ColaboratorFactory
    public class NotificationFactory : INotificationFactory
    {
        // // Although manifests are passed in, injecting the factory allows for potential future validation/creation logic here.
        private readonly IManifestFactory _manifestFactory;

        // // Constructor injecting dependencies (only ManifestFactory for now)
        public NotificationFactory(IManifestFactory manifestFactory)
        {
             _manifestFactory = manifestFactory ?? throw new ArgumentNullException(nameof(manifestFactory));
        }

        // // Creates a new Notification aggregate instance.
        public Notification NewNotification(
            string idValue,
            string representativeIdValue,
            string organizationIdValue,
            string vesselIMOValue,
            int cargoVolume,
            string specialRequirements,
            DateTime expectedArrival,
            DateTime expectedDeparture,
            CargoType cargoType,
            string captainName,
            int numCrewMembers,
            IEnumerable<Tuple<string, string>>? safetyOfficersData,
            IEnumerable<Manifest>? initialManifests)
        {
            // // 1. Create simple Value Objects and Identifiers
            Identifier id = new Identifier(idValue); // // Assumes valid "NTF..." format passed in
            Identifier representativeId = new Identifier(representativeIdValue);
            Identifier organizationId = new Identifier(organizationIdValue);
            IMO vesselIMO = new IMO(vesselIMOValue);

            // // 2. Create complex Value Objects (CrewInformation needs SafetyOfficers)
            List<SafetyOfficer> safetyOfficers = new List<SafetyOfficer>();
            if (safetyOfficersData != null)
            {
                foreach (var officerData in safetyOfficersData)
                {
                    // // Construct each SafetyOfficer VO
                    safetyOfficers.Add(new SafetyOfficer(officerData.Item1, officerData.Item2));
                }
            }
            // // Construct the CrewInformation VO
            CrewInformation crewInfo = new CrewInformation(captainName, numCrewMembers, safetyOfficers);

            // // 3. Create the Aggregate Root, passing VOs and initial manifests
            // // The Notification constructor handles validation, including crew info rules
            // // and adding manifests while checking consistency rules.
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
                crewInfo,
                initialManifests // // Pass the already created manifests
            );
        }
    }
}