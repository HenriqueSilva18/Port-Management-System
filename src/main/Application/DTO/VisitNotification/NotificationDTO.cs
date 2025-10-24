using System;
using System.Collections.Generic;
using System.Linq;
using Domain.Model.VisitNotification;
using Domain.Model.CargoManifest; // // For ManifestDTO, CargoType
using Application.DTO.CargoManifest; // // For ManifestDTO

namespace Application.DTO.VisitNotification
{
    // // DTO for the Notification Aggregate Root.
    public class NotificationDTO
    {
        // // --- Primary / Foreign Keys (Nullable for Input) ---
        public string? Id { get; set; } // // Nullable for auto-generation on creation
        public string RepresentativeId { get; set; }
        public string OrganizationId { get; set; }
        public string VesselIMO { get; set; }
        public string? AssignedDock { get; set; } // // Nullable for optional value / output

        // // --- Data Fields ---
        public int CargoVolume { get; set; }
        public string SpecialRequirements { get; set; }
        public DateTime ExpectedArrival { get; set; }
        public DateTime ExpectedDeparture { get; set; }
        public CargoType CargoType { get; set; } // // Enum maps directly

        // // --- Status ---
        public NotificationStatus Status { get; set; }
        public string? RejectionReason { get; set; }

        // // --- Value Objects / Children ---
        public CrewInformationDTO CrewInfo { get; set; }
        public List<DecisionLogEntryDTO> DecisionLog { get; set; }
        public List<ManifestDTO> Manifests { get; set; }

        // // Default constructor.
        public NotificationDTO()
        {
            CrewInfo = new CrewInformationDTO();
            DecisionLog = new List<DecisionLogEntryDTO>();
            Manifests = new List<ManifestDTO>();
        }

        // // Parameterized constructor for Output Mapping.
        public NotificationDTO(string id, string representativeId, string organizationId, string vesselIMO) : this()
        {
            this.Id = id;
            this.RepresentativeId = representativeId;
            this.OrganizationId = organizationId;
            this.VesselIMO = vesselIMO;
        }

        // // --- Static Mappers ---

        // // Converts a Notification domain object to a NotificationDTO.
        static public NotificationDTO ToDTO(Notification notification)
        {
            // // 1. Map root properties
            var dto = new NotificationDTO(
                notification.Id.Value,
                notification.RepresentativeId.Value,
                notification.OrganizationId.Value,
                notification.VesselIMO.Value
            );

            dto.CargoVolume = notification.CargoVolume;
            dto.SpecialRequirements = notification.SpecialRequirements;
            dto.ExpectedArrival = notification.ExpectedArrival;
            dto.ExpectedDeparture = notification.ExpectedDeparture;
            dto.CargoType = notification.CargoType;
            dto.Status = notification.Status;
            dto.RejectionReason = notification.RejectionReason;
            dto.AssignedDock = notification.AssignedDock?.Value;

            // // 2. Map Crew Information VO (flattening SafetyOfficers)
            dto.CrewInfo = new CrewInformationDTO
            {
                CaptainName = notification.CrewInfo.CaptainName,
                NumCrewMembers = notification.CrewInfo.NumCrewMembers,
                SafetyOfficers = notification.CrewInfo.SafetyOfficers
                    .Select(so => new SafetyOfficerDTO { Name = so.Name, CertificationNumber = so.CertificationNumber })
                    .ToList()
            };

            // // 3. Map Decision Log VO
            dto.DecisionLog = notification.DecisionLog
                .Select(dl => new DecisionLogEntryDTO
                {
                    Timestamp = dl.Timestamp,
                    OfficerId = dl.OfficerId.Value,
                    DecisionOutcome = dl.DecisionOutcome,
                    ReasonOrDockInfo = dl.ReasonOrDockInfo
                })
                .ToList();

            // // 4. Map Manifest Children (using existing ManifestDTO mapper)
            dto.Manifests = ManifestDTO.ToDTO(notification.Manifests).ToList();

            return dto;
        }

        // // Converts an enumerable of Notification domain objects to a list of NotificationDTOs.
        static public IEnumerable<NotificationDTO> ToDTO(IEnumerable<Notification> notifications)
        {
            return notifications.Select(ToDTO).ToList();
        }
    }
}