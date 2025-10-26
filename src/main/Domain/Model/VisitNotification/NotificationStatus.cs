// src/main/Domain/Model/VisitNotification/NotificationStatus.cs
namespace Domain.Model.VisitNotification
{
    // Represents the lifecycle status of a Vessel Visit Notification.
    public enum NotificationStatus
    {
        // Being drafted or modified by the agent.
        // This is the initial state upon creation.
        IN_PROGRESS,       
        
        // Submitted for approval by the Port Authority.
        SUBMITTED,         
        
        // Approved by the Port Authority, dock assigned.
        APPROVED,          
        
        // Rejected by the Port Authority, reason provided.
        REJECTED,          
        
        // Withdrawn by the agent before a decision was made.
        WITHDRAWN          
    }
}