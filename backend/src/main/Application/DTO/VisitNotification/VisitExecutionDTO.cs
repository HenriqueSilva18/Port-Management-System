using System;
using System.Collections.Generic;
using System.Linq;
using Domain.Model.VisitNotification;

namespace Application.DTO.VisitNotification
{
    // DTO for the VisitExecution Aggregate Root (used primarily for OUTPUT).
    public class VisitExecutionDTO
    {
        // --- Primary / Foreign Keys ---
        public string Id { get; set; }
        public string NotificationId { get; set; }
        public string VesselIMO { get; set; }
        
        // --- Data Fields ---
        public DateTime ActualArrivalTime { get; set; }
        public string CreatorId { get; set; }
        public VisitExecutionStatus Status { get; set; }
        public DateTime CreatedAt { get; set; }

        // Default constructor.
        public VisitExecutionDTO() 
        {
        }
        
        // --- Static Mappers ---

        // Converts a VisitExecution domain object to a VisitExecutionDTO.
        public static VisitExecutionDTO ToDTO(VisitExecution execution) 
        {
            if (execution == null) return null;

            return new VisitExecutionDTO
            {
                Id = execution.Id.Value,
                NotificationId = execution.NotificationId.Value,
                VesselIMO = execution.VesselIMO.Value,
                ActualArrivalTime = execution.ActualArrivalTime,
                CreatorId = execution.CreatorId.Value,
                Status = execution.Status,
                CreatedAt = execution.CreatedAt
            };
        }

        // Converts an enumerable of VisitExecution domain objects to a list of VisitExecutionDTOs.
        public static IEnumerable<VisitExecutionDTO> ToDTO(IEnumerable<VisitExecution> executions)
        {
            return executions?.Select(ToDTO).ToList() ?? new List<VisitExecutionDTO>();
        }
    }
}
