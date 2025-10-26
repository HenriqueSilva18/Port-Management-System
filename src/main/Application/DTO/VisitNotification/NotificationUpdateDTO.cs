// src/main/Application/DTO/VisitNotification/NotificationUpdateDTO.cs
using System;
using System.Collections.Generic;
using Domain.Model.CargoManifest; // For CargoType enum

namespace Application.DTO.VisitNotification
{
    /// <summary>
    /// DTO used for updating an existing Notification via PUT request.
    /// Only applicable when the Notification status is 'IN_PROGRESS'.
    /// </summary>
    public class NotificationUpdateDTO
    {
        // Fields allowed for update
        public int CargoVolume { get; set; }
        public string SpecialRequirements { get; set; }
        public DateTime ExpectedArrival { get; set; }
        public DateTime ExpectedDeparture { get; set; }
        public CargoType CargoType { get; set; } // Allowing change, but service must validate HAZMAT rules again
        public CrewInformationInputDTO CrewInfo { get; set; }

        // Note: Updating Manifests via this DTO is complex.
        // It's generally better to have dedicated endpoints for Manifest management (POST/PUT/DELETE /api/manifest/{manifestId}/entry/{entryId})
        // If included here, the service logic would need to handle adding/updating/deleting manifests and entries carefully.
        // public List<ManifestWithEntriesInputDTO> Manifests { get; set; }

        // Constructor to initialize nested objects
        public NotificationUpdateDTO()
        {
            CrewInfo = new CrewInformationInputDTO();
            // Manifests = new List<ManifestWithEntriesInputDTO>();
        }
    }
}