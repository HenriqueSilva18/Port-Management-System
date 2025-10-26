using System;
using System.Collections.Generic;
using System.Linq;
using Domain.Model.VisitNotification;
using Domain.Model.CargoManifest; // For CargoType enum
// We no longer need Application.DTO.CargoManifest

namespace Application.DTO.VisitNotification
{
    // DTO for the Notification Aggregate Root (used primarily for OUTPUT).
    public class NotificationDTO
    {
        // --- Primary / Foreign Keys ---
        public string Id { get; set; } 
        public string RepresentativeId { get; set; }
        public string OrganizationId { get; set; }
        public string VesselIMO { get; set; }
        public string? AssignedDock { get; set; } 

        // --- Data Fields ---
        public int CargoVolume { get; set; }
        public string SpecialRequirements { get; set; }
        public DateTime ExpectedArrival { get; set; }
        public DateTime ExpectedDeparture { get; set; }
        public CargoType CargoType { get; set; } 

        // --- Status ---
        public NotificationStatus Status { get; set; }
        public string? RejectionReason { get; set; }

        // --- Value Objects / Children ---
        public CrewInformationDTO CrewInfo { get; set; }
        public List<DecisionLogEntryDTO> DecisionLog { get; set; }
        
        // *** REMOVED Manifests List ***
        // public List<ManifestDTO> Manifests { get; set; } 

        // Default constructor.
        public NotificationDTO() 
        {
            CrewInfo = new CrewInformationDTO();
            DecisionLog = new List<DecisionLogEntryDTO>();
            // Manifests = new List<ManifestDTO>(); // Removed
        }
        
        // --- Static Mappers ---

        // Converts a Notification domain object to a NotificationDTO.
        static public NotificationDTO ToDTO(Notification notification) 
        {
            if (notification == null) return null;

            // 1. Map the aggregate root properties
            var dto = new NotificationDTO
            {
                Id = notification.Id.Value,
                RepresentativeId = notification.RepresentativeId.Value,
                OrganizationId = notification.OrganizationId.Value,
                VesselIMO = notification.VesselIMO.Value,
                CargoVolume = notification.CargoVolume,
                SpecialRequirements = notification.SpecialRequirements,
                ExpectedArrival = notification.ExpectedArrival,
                ExpectedDeparture = notification.ExpectedDeparture,
                CargoType = notification.CargoType,
                Status = notification.Status,
                RejectionReason = notification.RejectionReason,
                AssignedDock = notification.AssignedDock?.Value
            };

            // 2. Map Crew Information VO (including SafetyOfficers)
            dto.CrewInfo = new CrewInformationDTO
            {
                CaptainName = notification.CrewInfo.CaptainName,
                NumCrewMembers = notification.CrewInfo.NumCrewMembers,
                SafetyOfficers = notification.CrewInfo.SafetyOfficers
                    .Select(so => new SafetyOfficerDTO 
                    { 
                        Id = so.Id.Value, // <-- Map ID
                        Name = so.Name, 
                        Nationality = so.Nationality // <-- Map Nationality
                    })
                    .ToList()
            };

            // 3. Map Decision Log VO
            dto.DecisionLog = notification.DecisionLog
                .Select(dl => new DecisionLogEntryDTO
                {
                    Timestamp = dl.Timestamp,
                    OfficerId = dl.OfficerId.Value,
                    DecisionOutcome = dl.DecisionOutcome,
                    ReasonOrDockInfo = dl.ReasonOrDockInfo
                })
                .ToList();

            // 4. *** REMOVED Manifest mapping ***
            // dto.Manifests = ManifestDTO.ToDTO(notification.Manifests).ToList(); // Removed

            return dto;
        }

        // Converts an enumerable of Notification domain objects to a list of NotificationDTOs.
        static public IEnumerable<NotificationDTO> ToDTO(IEnumerable<Notification> notifications)
        {
            return notifications?.Select(ToDTO).ToList() ?? new List<NotificationDTO>();
        }
    }
}