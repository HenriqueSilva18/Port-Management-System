using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Linq;
using Domain.Model.VisitNotification; // // For domain classes
using Domain.Model.CargoManifest;     // // For CargoType enum
using DataModel.Model.CargoManifest;  // // For ManifestDataModel relation

namespace DataModel.Model.VisitNotification
{
    // // DataModel for the Notification aggregate root.
    // // Follows the structure of ColaboratorDataModel
    public class NotificationDataModel
    {
        // // Primary Key (e.g., "NTF1234567")
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.None)] // // ID provided by application
        public string Id { get; set; }

        // // Foreign Keys (storing Identifier.Value or IMO.Value)
        public string RepresentativeId { get; set; }
        public string OrganizationId { get; set; }
        public string VesselIMO { get; set; }
        public string? AssignedDock { get; set; } // // Nullable Identifier.Value

        // // Cargo & Schedule Details
        public int CargoVolume { get; set; }
        public string SpecialRequirements { get; set; }
        public DateTime ExpectedArrival { get; set; }
        public DateTime ExpectedDeparture { get; set; }
        public CargoType CargoType { get; set; } // // Enum maps directly

        // // Status & Rejection Reason
        public NotificationStatus Status { get; set; } // // Enum maps directly
        public string? RejectionReason { get; set; }

        // // Flattened Crew Information (Captain, NumMembers)
        // // SafetyOfficers are in a separate table
        public string CaptainName { get; set; }
        public int NumCrewMembers { get; set; }

        // // --- Collections for Related Data ---

        // // Collection of associated Safety Officers (one-to-many)
        public virtual ICollection<SafetyOfficerDataModel> SafetyOfficers { get; set; }

        // // Collection of decision logs (one-to-many)
        public virtual ICollection<DecisionLogEntryDataModel> DecisionLog { get; set; }

        // // Collection of associated Manifests (one-to-many)
        // // This links to the ManifestDataModel defined previously
        public virtual ICollection<ManifestDataModel> Manifests { get; set; }


        // // Default constructor (required by EF Core).
        public NotificationDataModel()
        {
            SafetyOfficers = new HashSet<SafetyOfficerDataModel>();
            DecisionLog = new HashSet<DecisionLogEntryDataModel>();
            Manifests = new HashSet<ManifestDataModel>();
        }

        // // Constructor to map from the Domain aggregate.
        public NotificationDataModel(Notification notification)
        {
            Id = notification.Id.Value;
            RepresentativeId = notification.RepresentativeId.Value;
            OrganizationId = notification.OrganizationId.Value;
            VesselIMO = notification.VesselIMO.Value;
            AssignedDock = notification.AssignedDock?.Value; // // Use null-conditional access

            CargoVolume = notification.CargoVolume;
            SpecialRequirements = notification.SpecialRequirements;
            ExpectedArrival = notification.ExpectedArrival;
            ExpectedDeparture = notification.ExpectedDeparture;
            CargoType = notification.CargoType;

            Status = notification.Status;
            RejectionReason = notification.RejectionReason;

            // // Map flattened Crew Info
            CaptainName = notification.CrewInfo.CaptainName;
            NumCrewMembers = notification.CrewInfo.NumCrewMembers;

            // // Map collections by creating the respective DataModels
            // // Pass 'Id' (this.Id) to establish the foreign key link.
            SafetyOfficers = notification.CrewInfo.SafetyOfficers
                .Select(so => new SafetyOfficerDataModel(so, this.Id))
                .ToHashSet();

            DecisionLog = notification.DecisionLog
                .Select(dl => new DecisionLogEntryDataModel(dl, this.Id))
                .ToHashSet();

            // // Map Manifests - assumes ManifestDataModel has a suitable constructor
            // // Important: This assumes you handle the Manifest -> ManifestDataModel mapping correctly.
            // // If ManifestDataModel's constructor doesn't set NotificationId, you need to adjust.
             Manifests = notification.Manifests
                 .Select(m => new ManifestDataModel(m)) // // Assumes ManifestDataModel(Manifest m) exists
                 .ToHashSet();
             // // Ensure ManifestDataModel correctly stores NotificationId based on the Manifest object
             // // The constructor provided for ManifestDataModel already does this
        }
    }
}