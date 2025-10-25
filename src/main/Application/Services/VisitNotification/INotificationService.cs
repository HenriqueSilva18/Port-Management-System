using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Application.DTO.VisitNotification;
using Domain.Model.VisitNotification;

namespace Application.Services.VisitNotification
{
    // // Interface for the Notification application service.
    // // Defines operations for creating, retrieving, and managing the status of notifications.
    public interface INotificationService
    {
        // // Retrieval methods
        Task<IEnumerable<NotificationDTO>> GetAllAsync();
        Task<NotificationDTO?> GetByIdAsync(string notificationId);
        
        // // Retrieval for user stories
        Task<IEnumerable<NotificationDTO>> GetNotificationsByAgentAsync(string representativeId);
        Task<IEnumerable<NotificationDTO>> FindNotificationsByCriteriaAsync(
            string? representativeId = null,
            string? organizationId = null,
            string? vesselIMO = null,
            NotificationStatus? status = null,
            DateTime? startDate = null,
            DateTime? endDate = null);

        // // Creation and Submission
        // // Creates the Notification and all associated Manifests in one transaction.
        Task<NotificationDTO?> AddNotificationAsync(NotificationDTO notificationDTO, List<string> errorMessages);
        Task<NotificationDTO?> SubmitNotificationAsync(string notificationId, List<string> errorMessages);

        // // Agent Action: Update and Withdraw
        // // Used by the agent to modify details while IN_PROGRESS or REJECTED.
        Task<NotificationDTO?> UpdateNotificationDetailsAsync(string notificationId, NotificationDTO updateDTO, List<string> errorMessages);
        Task<NotificationDTO?> WithdrawNotificationAsync(string notificationId, List<string> errorMessages);

        // // Officer Actions: Approve/Reject
        Task<NotificationDTO?> ApproveNotificationAsync(string notificationId, string officerId, string assignedDockId, List<string> errorMessages);
        Task<NotificationDTO?> RejectNotificationAsync(string notificationId, string officerId, string reason, List<string> errorMessages);
    }
}