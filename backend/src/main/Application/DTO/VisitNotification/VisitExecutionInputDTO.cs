using System;

namespace Application.DTO.VisitNotification
{
    // Input DTO for VisitExecution (used in POST requests).
    public class VisitExecutionInputDTO
    {
        // --- Required Foreign Keys ---
        public string NotificationId { get; set; }
        
        // --- Data Fields ---
        public DateTime ActualArrivalTime { get; set; }
        public string CreatorId { get; set; }

        // Default constructor.
        public VisitExecutionInputDTO()
        {
        }
    }
}
