using System;
using Domain.Model.VisitNotification;

namespace Application.DTO.VisitNotification
{
    // // DTO for the DecisionLogEntry Value Object (used for output/auditing).
    public class DecisionLogEntryDTO
    {
        public DateTime Timestamp { get; set; }
        public string OfficerId { get; set; } // // Flattened Identifier
        public NotificationStatus DecisionOutcome { get; set; }
        public string? ReasonOrDockInfo { get; set; }

        public DecisionLogEntryDTO() {}
    }
}