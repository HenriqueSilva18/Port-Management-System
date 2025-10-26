using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Application.DTO.VisitNotification; // Includes InputDTOs now
using Domain.Model.VisitNotification;

namespace Application.Services.VisitNotification
{
    // Interface for the Notification application service.
    public interface INotificationService
    {
        // --- Retrieval methods (Return Output DTOs) ---
        Task<IEnumerable<NotificationDTO>> GetAllAsync();
        Task<NotificationDTO?> GetByIdAsync(string notificationId);
        Task<IEnumerable<NotificationDTO>> GetNotificationsByAgentAsync(string representativeId);
        Task<IEnumerable<NotificationDTO>> FindNotificationsByCriteriaAsync(
            string? representativeId = null,
            string? organizationId = null,
            string? vesselIMO = null,
            NotificationStatus? status = null,
            DateTime? startDate = null,
            DateTime? endDate = null);

        // --- Creation (Uses Input DTO) ---
        Task<NotificationDTO?> AddNotificationAsync(NotificationInputDTO notificationInputDTO, List<string> errorMessages);
        
        // --- State Transitions (Use IDs and specific parameters) ---
        Task<NotificationDTO?> SubmitNotificationAsync(string notificationId, List<string> errorMessages);
        Task<NotificationDTO?> WithdrawNotificationAsync(string notificationId, List<string> errorMessages);
        Task<NotificationDTO?> ApproveNotificationAsync(string notificationId, string officerId, string assignedDockId, List<string> errorMessages);
        Task<NotificationDTO?> RejectNotificationAsync(string notificationId, string officerId, string reason, List<string> errorMessages);

        // --- Update (Consider specific Input DTOs if needed) ---
        // For now, let's assume updates might need a more specific DTO or separate methods
        // Task<NotificationDTO?> UpdateNotificationDetailsAsync(string notificationId, NotificationUpdateDTO updateDTO, List<string> errorMessages); 
    }
}