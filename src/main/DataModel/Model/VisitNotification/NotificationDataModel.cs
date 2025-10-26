using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Linq;
using Domain.Model.VisitNotification; // For domain classes
using Domain.Model.CargoManifest;     // For CargoType enum
// We NO LONGER need DataModel.Model.CargoManifest

namespace DataModel.Model.VisitNotification
{
    // DataModel for the Notification aggregate root.
    public class NotificationDataModel
    {
        // Primary Key (e.g., "VNF1234567")
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.None)] // ID provided by application
        public string Id { get; set; }

        // --- Foreign Keys (storing Identifier.Value or IMO.Value) ---
        public string RepresentativeId { get; set; }
        public string OrganizationId { get; set; }
        public string VesselIMO { get; set; }
        public string? AssignedDock { get; set; } // Nullable Identifier.Value

        // --- Cargo & Schedule Details ---
        public int CargoVolume { get; set; }
        public string SpecialRequirements { get; set; }
        public DateTime ExpectedArrival { get; set; }
        public DateTime ExpectedDeparture { get; set; }
        public CargoType CargoType { get; set; } // Enum maps directly

        // --- Status & Rejection Reason ---
        public NotificationStatus Status { get; set; }
        public string? RejectionReason { get; set; }

        // --- Flattened Crew Information (from VO) ---
        public string CaptainName { get; set; }
        public int NumCrewMembers { get; set; }
        
        // --- Child Collections (Owned by this Aggregate) ---
        
        // 1-to-Many relationship with SafetyOfficers
        public virtual ICollection<SafetyOfficerDataModel> SafetyOfficers { get; set; }
        
        // 1-to-Many relationship with DecisionLogEntries
        public virtual ICollection<DecisionLogEntryDataModel> DecisionLog { get; set; }

        // *** NOTE: The Manifests collection was REMOVED. ***
        // Manifests are a separate aggregate and will reference this Notification's Id.
        
        // Default constructor (required by EF Core).
        public NotificationDataModel()
        {
            SafetyOfficers = new HashSet<SafetyOfficerDataModel>();
            DecisionLog = new HashSet<DecisionLogEntryDataModel>();
        }

        // Constructor to map from the Domain aggregate.
        public NotificationDataModel(Notification notification)
        {
            Id = notification.Id.Value;
            RepresentativeId = notification.RepresentativeId.Value;
            OrganizationId = notification.OrganizationId.Value;
            VesselIMO = notification.VesselIMO.Value;
            AssignedDock = notification.AssignedDock?.Value;

            CargoVolume = notification.CargoVolume;
            SpecialRequirements = notification.SpecialRequirements;
            ExpectedArrival = notification.ExpectedArrival;
            ExpectedDeparture = notification.ExpectedDeparture;
            CargoType = notification.CargoType;

            Status = notification.Status;
            RejectionReason = notification.RejectionReason;

            // Map flattened Crew Info
            CaptainName = notification.CrewInfo.CaptainName;
            NumCrewMembers = notification.CrewInfo.NumCrewMembers;

            // Map child collections by creating their respective DataModels
            // Pass 'Id' (this.Id) to establish the foreign key link.
            SafetyOfficers = notification.CrewInfo.SafetyOfficers
                .Select(so => new SafetyOfficerDataModel(so, this.Id))
                .ToHashSet();

            DecisionLog = notification.DecisionLog
                .Select(dl => new DecisionLogEntryDataModel(dl, this.Id))
                .ToHashSet();
            
            // No manifest mapping needed here.
        }
    }
}