using Domain.Model.Shared;
using Domain.Model.Vessel;
using System;

namespace Domain.Model.VisitNotification
{
    // Aggregate Root for the Vessel Visit Execution (VVE).
    public class VisitExecution
    {
        // --- Properties ---

        // Primary Key (e.g., VVE0000001).
        public Identifier Id { get; private set; }
        
        // Foreign key to the Notification (VVN) that this execution is based on.
        public Identifier NotificationId { get; private set; }
        
        // Value Object for the vessel's IMO number.
        public IMO VesselIMO { get; private set; }
        
        // Actual arrival time at the port.
        public DateTime ActualArrivalTime { get; private set; }
        
        // Creator user ID (Logistics Operator who created this VVE).
        public CitizenId CreatorId { get; private set; }
        
        // Current status (e.g., IN_PROGRESS, COMPLETED, CANCELLED).
        public VisitExecutionStatus Status { get; private set; }
        
        // Creation timestamp.
        public DateTime CreatedAt { get; private set; }

        // --- Constructors ---

        // Private constructor for persistence/mapping (e.g., EF Core).
        private VisitExecution() 
        {
        }
        
        // Public constructor for creating a new VisitExecution.
        public VisitExecution(
            Identifier id,
            Identifier notificationId,
            IMO vesselIMO,
            DateTime actualArrivalTime,
            CitizenId creatorId)
        {
            // --- 1. Validate parameters ---
            
            if (id == null) throw new ArgumentNullException(nameof(id));
            if (!id.Value.StartsWith("VVE"))
            {
                throw new ArgumentException("VisitExecution Id must start with 'VVE'.", nameof(id));
            }

            if (notificationId == null) throw new ArgumentNullException(nameof(notificationId));
            if (!notificationId.Value.StartsWith("VNF"))
            {
                throw new ArgumentException("NotificationId must start with 'VNF'.", nameof(notificationId));
            }

            if (vesselIMO == null) throw new ArgumentNullException(nameof(vesselIMO));
            if (creatorId == null) throw new ArgumentNullException(nameof(creatorId));

            // --- 2. Assign properties ---
            
            this.Id = id;
            this.NotificationId = notificationId;
            this.VesselIMO = vesselIMO;
            this.ActualArrivalTime = actualArrivalTime;
            this.CreatorId = creatorId;
            
            // --- 3. Set initial state ---
            
            this.Status = VisitExecutionStatus.IN_PROGRESS;
            this.CreatedAt = DateTime.UtcNow;
        }
    }
}
