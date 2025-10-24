using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Domain.Model.VisitNotification; // // For domain classes

namespace DataModel.Model.VisitNotification
{
    // // DataModel representing a DecisionLogEntry for persistence.
    public class DecisionLogEntryDataModel
    {
        // // Primary Key (auto-generated)
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long Id { get; set; }

        // // Flattened properties from the VO
        public DateTime Timestamp { get; set; }
        public string OfficerId { get; set; } // // Storing Identifier.Value
        public NotificationStatus DecisionOutcome { get; set; } // // Enum maps directly
        public string? ReasonOrDockInfo { get; set; }

        // // Foreign Key to link back to the Notification
        public string NotificationId { get; set; }
        public virtual NotificationDataModel Notification { get; set; }


        // // Default constructor (required by EF Core).
        public DecisionLogEntryDataModel() { }

        // // Constructor to map from the Domain VO.
        // // Requires the parent Notification ID.
        public DecisionLogEntryDataModel(DecisionLogEntry logEntry, string notificationId)
        {
            Timestamp = logEntry.Timestamp;
            OfficerId = logEntry.OfficerId.Value;
            DecisionOutcome = logEntry.DecisionOutcome;
            ReasonOrDockInfo = logEntry.ReasonOrDockInfo;
            NotificationId = notificationId;
        }
    }
}