using System;
using Domain.Model.VisitNotification;

namespace Application.DTO.VisitNotification
{
    // DTO for the DecisionLogEntry Value Object.
    public class DecisionLogEntryDTO
    {
        public DateTime Timestamp { get; set; }
        public string OfficerId { get; set; }
        public NotificationStatus DecisionOutcome { get; set; }
        public string? ReasonOrDockInfo { get; set; }

        public DecisionLogEntryDTO() {}
    }
}