using System.Collections.Generic;
using System.Threading.Tasks;
using Application.DTO.VisitNotification;

namespace Application.Services.VisitNotification
{
    // Service interface for VisitExecution operations.
    public interface IVisitExecutionService
    {
        // Retrieval Methods
        Task<IEnumerable<VisitExecutionDTO>> GetAllAsync();
        Task<VisitExecutionDTO?> GetByIdAsync(string executionId);
        Task<IEnumerable<VisitExecutionDTO>> GetByNotificationIdAsync(string notificationId);
        
        // Creation Method
        Task<VisitExecutionDTO?> CreateVisitExecutionAsync(VisitExecutionInputDTO inputDTO, List<string> errorMessages);
    }
}
