using System;
using Domain.Model.Shared;

namespace Domain.Model.VisitNotification
{
    // // Value Object representing a decision made on the notification (approve/reject).
    public class DecisionLogEntry
    {
        public DateTime Timestamp { get; private set; }
        public Identifier OfficerId { get; private set; } // // Assuming officers have Identifiers
        public NotificationStatus DecisionOutcome { get; private set; } // // Must be APPROVED or REJECTED
        public string? ReasonOrDockInfo { get; private set; } // // Stores rejection reason or assigned dock ID

        // // Private constructor for persistence/mapping
        private DecisionLogEntry() { }

        // // Public constructor
        public DecisionLogEntry(DateTime timestamp, Identifier officerId, NotificationStatus decisionOutcome, string? reasonOrDockInfo)
        {
            if (officerId == null) throw new ArgumentNullException(nameof(officerId));
            // // Ensures only valid decision outcomes are logged
            if (decisionOutcome != NotificationStatus.APPROVED && decisionOutcome != NotificationStatus.REJECTED)
                throw new ArgumentException("Decision outcome must be APPROVED or REJECTED.", nameof(decisionOutcome));
            if (decisionOutcome == NotificationStatus.REJECTED && string.IsNullOrWhiteSpace(reasonOrDockInfo))
                throw new ArgumentException("Rejection reason cannot be empty.", nameof(reasonOrDockInfo));
            if (decisionOutcome == NotificationStatus.APPROVED && string.IsNullOrWhiteSpace(reasonOrDockInfo))
                 throw new ArgumentException("Assigned dock information cannot be empty for approval.", nameof(reasonOrDockInfo));


            Timestamp = timestamp;
            OfficerId = officerId;
            DecisionOutcome = decisionOutcome;
            ReasonOrDockInfo = reasonOrDockInfo;
        }

        // // --- Value Object Equality Methods ---
        public override bool Equals(object? obj)
        {
             if (obj == null || GetType() != obj.GetType()) return false;
             DecisionLogEntry other = (DecisionLogEntry)obj;
             return Timestamp == other.Timestamp &&
                    OfficerId == other.OfficerId &&
                    DecisionOutcome == other.DecisionOutcome &&
                    ReasonOrDockInfo == other.ReasonOrDockInfo;
        }

        public override int GetHashCode() => HashCode.Combine(Timestamp, OfficerId, DecisionOutcome, ReasonOrDockInfo);
    }
}