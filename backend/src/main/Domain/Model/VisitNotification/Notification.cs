
using Domain.Model.Shared;
using Domain.Model.Vessel;       // Assuming you have an IMO class here
using Domain.Model.CargoManifest; // For CargoType
using System;
using System.Collections.Generic;

namespace Domain.Model.VisitNotification
{
    // Aggregate Root for the Vessel Visit Notification.
    public class Notification
    {
        // --- Properties ---

        // Primary Key (e.g., NTF1234567).
        public Identifier Id { get; private set; }
        
        // Foreign key to the Representative who submitted this.
        public CitizenId RepresentativeId { get; private set; }
        
        // Foreign key to the Organization (Shipping Agent).
        public Identifier OrganizationId { get; private set; }
        
        // Value Object for the vessel's IMO number.
        public IMO VesselIMO { get; private set; }
        
        // Simple properties.
        public int CargoVolume { get; private set; }
        public string SpecialRequirements { get; private set; }
        public DateTime ExpectedArrival { get; private set; }
        public DateTime ExpectedDeparture { get; private set; }
        
        // Enum from the CargoManifest domain.
        public CargoType CargoType { get; private set; } 
        
        // Value Object holding crew details.
        public CrewInformation CrewInfo { get; private set; }
        
        // Current status (e.g., IN_PROGRESS, SUBMITTED).
        public NotificationStatus Status { get; private set; }
        
        // The assigned dock. Null on creation.
        public Identifier? AssignedDock { get; private set; }
        
        // The reason for rejection. Null on creation.
        public string? RejectionReason { get; private set; }

        // --- Child Value Objects (Decision Log) ---

        private readonly List<DecisionLogEntry> _decisionLog = new List<DecisionLogEntry>();
        public IEnumerable<DecisionLogEntry> DecisionLog => _decisionLog.AsReadOnly();

        // --- Constructors ---

        // Private constructor for persistence/mapping (e.g., EF Core).
        private Notification() 
        {
        }
        
        // Public constructor for creating a new Notification.
        public Notification(
            Identifier id,
            CitizenId representativeId,
            Identifier organizationId,
            IMO vesselIMO,
            int cargoVolume,
            string specialRequirements,
            DateTime expectedArrival,
            DateTime expectedDeparture,
            CargoType cargoType,
            CrewInformation crewInfo)
        {
            // --- 1. Validate parameters ---
            
            if (id == null) throw new ArgumentNullException(nameof(id));
            if (!id.Value.StartsWith("VNF"))
            {
                throw new ArgumentException("Notification Id must start with 'VNF'.", nameof(id));
            }

            if (representativeId == null) throw new ArgumentNullException(nameof(representativeId));
            if (organizationId == null) throw new ArgumentNullException(nameof(organizationId));
            if (vesselIMO == null) throw new ArgumentNullException(nameof(vesselIMO));
            if (crewInfo == null) throw new ArgumentNullException(nameof(crewInfo));

            if (expectedArrival >= expectedDeparture)
                throw new ArgumentException("Expected arrival must be before expected departure.", nameof(expectedArrival));

            // --- 2. Enforce CRITICAL Domain Rule ---
            // The aggregate root protects its state by validating the VOs passed to it.
            if (!crewInfo.IsValidForCargoType(cargoType))
            {
                throw new InvalidOperationException("HAZMAT cargo requires at least one Safety Officer to be listed in Crew Information.");
            }

            // --- 3. Assign properties ---
            
            this.Id = id;
            this.RepresentativeId = representativeId;
            this.OrganizationId = organizationId;
            this.VesselIMO = vesselIMO;
            this.CargoVolume = cargoVolume;
            this.SpecialRequirements = specialRequirements ?? string.Empty;
            this.ExpectedArrival = expectedArrival;
            this.ExpectedDeparture = expectedDeparture;
            this.CargoType = cargoType;
            this.CrewInfo = crewInfo;
            
            // --- 4. Set initial state ---
            
            this.Status = NotificationStatus.IN_PROGRESS; 
            this.AssignedDock = null; 
            this.RejectionReason = null;
        }
    }
}