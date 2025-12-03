using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Domain.Model.VisitNotification;

namespace DataModel.Model.VisitNotification
{
    // DataModel for the VisitExecution aggregate root.
    public class VisitExecutionDataModel
    {
        // Primary Key
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.None)]
        public string Id { get; set; }

        // --- Foreign Keys ---
        public string NotificationId { get; set; }
        public string VesselIMO { get; set; }
        
        // --- Data Fields ---
        public DateTime ActualArrivalTime { get; set; }
        public string CreatorId { get; set; }
        public VisitExecutionStatus Status { get; set; }
        public DateTime CreatedAt { get; set; }
        
        // Default constructor (required by EF Core).
        public VisitExecutionDataModel()
        {
        }

        // Constructor to map from the Domain aggregate.
        public VisitExecutionDataModel(VisitExecution execution)
        {
            Id = execution.Id.Value;
            NotificationId = execution.NotificationId.Value;
            VesselIMO = execution.VesselIMO.Value;
            ActualArrivalTime = execution.ActualArrivalTime;
            CreatorId = execution.CreatorId.Value;
            Status = execution.Status;
            CreatedAt = execution.CreatedAt;
        }
    }
}
