// src/main/Domain/Model/VisitNotification/DecisionLogEntry.cs
using System;
using Domain.Model.Shared;

namespace Domain.Model.VisitNotification
{
    // Value Object representing a decision made on the notification (approve/reject).
    public class DecisionLogEntry
    {
        public DateTime Timestamp { get; private set; }
        // The ID of the staff member who made the decision.
        public Identifier OfficerId { get; private set; } 
        // Must be APPROVED or REJECTED
        public NotificationStatus DecisionOutcome { get; private set; } 
        // Stores rejection reason (if REJECTED) or assigned dock ID (if APPROVED)
        public string ReasonOrDockInfo { get; private set; } 

        // Private constructor for persistence/mapping.
        private DecisionLogEntry() { }

        // Public constructor for creation.
        public DecisionLogEntry(DateTime timestamp, Identifier officerId, NotificationStatus decisionOutcome, string reasonOrDockInfo)
        {
            if (officerId == null) throw new ArgumentNullException(nameof(officerId));
            
            // Ensures only valid *final* decision outcomes are logged.
            if (decisionOutcome != NotificationStatus.APPROVED && decisionOutcome != NotificationStatus.REJECTED)
                throw new ArgumentException("Decision outcome must be APPROVED or REJECTED.", nameof(decisionOutcome));
            
            // A reason or a dock must be provided for the decision.
            if (string.IsNullOrWhiteSpace(reasonOrDockInfo))
                throw new ArgumentException("A reason or dock info must be provided.", nameof(reasonOrDockInfo));

            Timestamp = timestamp;
            OfficerId = officerId;
            DecisionOutcome = decisionOutcome;
            ReasonOrDockInfo = reasonOrDockInfo;
        }

        // --- Value Object Equality Methods ---
        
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