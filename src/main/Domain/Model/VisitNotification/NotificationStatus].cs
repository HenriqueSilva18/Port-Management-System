namespace Domain.Model.VisitNotification
{
    // // Represents the lifecycle status of a Vessel Visit Notification.
    public enum NotificationStatus
    {
        IN_PROGRESS,       // // Being drafted or modified by the agent
        SUBMITTED,         // // Submitted for approval by the Port Authority
        APPROVED,          // // Approved by the Port Authority, dock assigned
        REJECTED,          // // Rejected by the Port Authority, reason provided
        WITHDRAWN          // // Withdrawn by the agent before a decision was made
    }
}