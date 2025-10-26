using System;
using System.Collections.Generic;
using Domain.Model.CargoManifest;     // For CargoType enum
using Application.DTO.CargoManifest; // For ManifestWithEntriesInputDTO

namespace Application.DTO.VisitNotification
{
    // Input DTO for Notification (used in POST requests).
    // Now includes Manifest data.
    public class NotificationInputDTO
    {
        // --- Required Foreign Keys ---
        public string RepresentativeId { get; set; }
        public string OrganizationId { get; set; }
        public string VesselIMO { get; set; }

        // --- Data Fields ---
        public int CargoVolume { get; set; }
        public string SpecialRequirements { get; set; }
        public DateTime ExpectedArrival { get; set; }
        public DateTime ExpectedDeparture { get; set; }
        public CargoType CargoType { get; set; }

        // --- Value Objects / Children (Input Versions) ---
        public CrewInformationInputDTO CrewInfo { get; set; }

        // --- Manifests to be created ---
        // Can contain 0, 1 (Loading OR Unloading), or 2 (one Loading AND one Unloading) manifests.
        public List<ManifestWithEntriesInputDTO> Manifests { get; set; }

        // Default constructor.
        public NotificationInputDTO()
        {
            CrewInfo = new CrewInformationInputDTO();
            Manifests = new List<ManifestWithEntriesInputDTO>(); // Initialize the list
        }
    }
}