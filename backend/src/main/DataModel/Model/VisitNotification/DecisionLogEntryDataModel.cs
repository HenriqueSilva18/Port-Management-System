using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Domain.Model.VisitNotification;

namespace DataModel.Model.VisitNotification
{
    // DataModel representing a DecisionLogEntry for persistence.
    public class DecisionLogEntryDataModel
    {
        // Primary Key (auto-generated)
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long Id { get; set; }

        // Flattened properties from the VO
        public DateTime Timestamp { get; set; }
        public string OfficerId { get; set; }
        public NotificationStatus DecisionOutcome { get; set; }
        public string? ReasonOrDockInfo { get; set; }
        
        public string NotificationId { get; set; }
        public virtual NotificationDataModel Notification { get; set; }


        // Default constructor (required by EF Core).
        public DecisionLogEntryDataModel() { }

        // Constructor to map from the Domain VO.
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