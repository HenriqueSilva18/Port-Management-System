using Domain.Model.Shared;
using Domain.Model.Vessel;
using Domain.Model.CargoManifest; // // Uses existing CargoType and Manifest
using System;
using System.Collections.Generic;
using System.Linq;

namespace Domain.Model.VisitNotification
{
    // // Aggregate Root for the Vessel Visit Notification.
    public class Notification
    {
        // // --- Properties ---

        public Identifier Id { get; private set; }
        public Identifier RepresentativeId { get; private set; }
        public Identifier OrganizationId { get; private set; }
        public IMO VesselIMO { get; private set; }
        public int CargoVolume { get; private set; }
        public string SpecialRequirements { get; private set; }
        public DateTime ExpectedArrival { get; private set; }
        public DateTime ExpectedDeparture { get; private set; }
        public CargoType CargoType { get; private set; } // // Uses CargoManifest.CargoType
        public CrewInformation CrewInfo { get; private set; }
        public NotificationStatus Status { get; private set; }
        public Identifier? AssignedDock { get; private set; }
        public string? RejectionReason { get; private set; }

        private readonly List<DecisionLogEntry> _decisionLog = new List<DecisionLogEntry>();
        public IEnumerable<DecisionLogEntry> DecisionLog => _decisionLog.AsReadOnly();

        private readonly List<Manifest> _manifests = new List<Manifest>();
        public IEnumerable<Manifest> Manifests => _manifests.AsReadOnly();

        // // --- Constructor ---
        private Notification() { }

        public Notification(
            Identifier id,
            Identifier representativeId,
            Identifier organizationId,
            IMO vesselIMO,
            int cargoVolume,
            string specialRequirements,
            DateTime expectedArrival,
            DateTime expectedDeparture,
            CargoType cargoType, // // Uses correct enum
            CrewInformation crewInfo,
            IEnumerable<Manifest>? initialManifests = null)
        {
            // // --- Basic Validations ---
            if (id == null) throw new ArgumentNullException(nameof(id));
            if (!id.Value.StartsWith("NTF")) throw new ArgumentException("Notification ID must start with 'NTF'.", nameof(id));
            // ... (other null checks) ...
            if (expectedDeparture <= expectedArrival) throw new ArgumentException("Departure date must be after arrival date.");
            if (crewInfo == null) throw new ArgumentNullException(nameof(crewInfo));

            // // --- Enforce CrewInfo rule ---
            if (!crewInfo.IsValidForCargoType(cargoType)) // // Calls updated method
                throw new InvalidOperationException("Safety officer information is mandatory for HAZMAT cargo.");

            this.Id = id;
            this.RepresentativeId = representativeId;
            this.OrganizationId = organizationId;
            this.VesselIMO = vesselIMO;
            this.CargoVolume = cargoVolume;
            this.SpecialRequirements = specialRequirements ?? string.Empty;
            this.ExpectedArrival = expectedArrival;
            this.ExpectedDeparture = expectedDeparture;
            this.CargoType = cargoType; // // Assigns correct enum type
            this.CrewInfo = crewInfo;
            this.Status = NotificationStatus.IN_PROGRESS; // // Initial status
            this.AssignedDock = null;
            this.RejectionReason = null;

            // // --- Add initial manifests ---
            if (initialManifests != null)
            {
                foreach (var manifest in initialManifests) { AddManifest(manifest); }
            }
        }

        // // --- Behavior Methods ---

        // // Method to submit for approval
        public void Submit()
        {
            // // Can submit if IN_PROGRESS or REJECTED (for resubmission)
            if (Status != NotificationStatus.IN_PROGRESS && Status != NotificationStatus.REJECTED)
                throw new InvalidOperationException($"Cannot submit notification with status {Status}.");

            ValidateManifests();
            if (!CrewInfo.IsValidForCargoType(this.CargoType))
                throw new InvalidOperationException("Safety officer information is mandatory for HAZMAT cargo before submission.");
            if (CargoVolume <= 0)
                throw new InvalidOperationException("Cargo Volume must be specified before submission.");

            Status = NotificationStatus.SUBMITTED;
            AssignedDock = null; // // Clear previous decision info
            RejectionReason = null;
        }

        // // Method to approve
        public void Approve(Identifier assignedDockId, Identifier officerId)
        {
            if (Status != NotificationStatus.SUBMITTED) // // Only approve if submitted
                throw new InvalidOperationException($"Cannot approve notification with status {Status}.");
            // ... (null checks for dockId, officerId) ...

            Status = NotificationStatus.APPROVED;
            AssignedDock = assignedDockId;
            RejectionReason = null;
            _decisionLog.Add(new DecisionLogEntry(DateTime.UtcNow, officerId, NotificationStatus.APPROVED, assignedDockId.Value));
        }

        // // Method to reject
        public void Reject(string reason, Identifier officerId)
        {
             if (Status != NotificationStatus.SUBMITTED) // // Only reject if submitted
                throw new InvalidOperationException($"Cannot reject notification with status {Status}.");
             // ... (null/whitespace check for reason, null check for officerId) ...

            Status = NotificationStatus.REJECTED;
            AssignedDock = null;
            RejectionReason = reason;
            _decisionLog.Add(new DecisionLogEntry(DateTime.UtcNow, officerId, NotificationStatus.REJECTED, reason));
        }

        // // Method to withdraw (added)
        public void Withdraw()
        {
            // // Can withdraw if IN_PROGRESS or SUBMITTED (before decision)
            if (Status != NotificationStatus.IN_PROGRESS && Status != NotificationStatus.SUBMITTED)
                throw new InvalidOperationException($"Cannot withdraw notification with status {Status}.");

            Status = NotificationStatus.WITHDRAWN;
            // // Optionally clear assigned dock/reason if withdrawing a resubmitted rejected one?
            // AssignedDock = null;
            // RejectionReason = null;
        }


        // // --- Methods for Modifying while IN_PROGRESS or REJECTED ---
        public void UpdateSchedule(DateTime newArrival, DateTime newDeparture)
        {
            EnsureModifiableStatus();
            // ... (validation) ...
            ExpectedArrival = newArrival;
            ExpectedDeparture = newDeparture;
        }

        public void UpdateCargoDetails(int newCargoVolume, CargoType newCargoType, string newSpecialRequirements) // // Uses correct enum
        {
            EnsureModifiableStatus();
            // ... (validation) ...
            CargoVolume = newCargoVolume;
            CargoType = newCargoType; // // Assigns correct enum type
            SpecialRequirements = newSpecialRequirements ?? string.Empty;
        }

         public void UpdateCrewInformation(CrewInformation newCrewInfo)
        {
            EnsureModifiableStatus();
            // ... (validation) ...
            CrewInfo = newCrewInfo;
        }

        public void AddManifest(Manifest manifest)
        {
            EnsureModifiableStatus();
            // ... (Rules: count <= 2, types different if 2, belongs to this notification, ID not duplicate) ...
             if (manifest == null) throw new ArgumentNullException(nameof(manifest));
             if (manifest.NotificationId != this.Id) throw new InvalidOperationException("Manifest belongs to a different notification.");
             if (_manifests.Count >= 2) throw new InvalidOperationException("Cannot have more than two manifests.");
             if (_manifests.Count == 1 && _manifests[0].OperationType == manifest.OperationType) throw new InvalidOperationException("If two manifests exist, one must be LOADING and the other UNLOADING.");
             if (_manifests.Any(m => m.Id == manifest.Id)) throw new InvalidOperationException($"Manifest with ID {manifest.Id.Value} already exists.");

            _manifests.Add(manifest);
        }

        public bool RemoveManifest(Identifier manifestId)
        {
            EnsureModifiableStatus();
            // ... (find and remove) ...
             if (manifestId == null) return false;
             var manifestToRemove = _manifests.FirstOrDefault(m => m.Id == manifestId);
             if (manifestToRemove != null) return _manifests.Remove(manifestToRemove);
             return false;
        }

        // // --- Helper Methods ---
        private void EnsureModifiableStatus()
        {
             // // Allow modification only if IN_PROGRESS or REJECTED
             if (Status != NotificationStatus.IN_PROGRESS && Status != NotificationStatus.REJECTED)
                throw new InvalidOperationException($"Cannot modify notification with status {Status}.");
        }

        private void ValidateManifests()
        {
            if (_manifests.Count == 2 && _manifests[0].OperationType == _manifests[1].OperationType)
            {
                 throw new InvalidOperationException("If two manifests exist, one must be LOADING and the other UNLOADING.");
            }
        }
    }
}