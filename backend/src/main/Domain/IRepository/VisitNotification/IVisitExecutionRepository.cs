using Domain.Model.VisitNotification;
using Domain.Model.Shared;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace Domain.IRepository.VisitNotification
{
    // Repository interface for VisitExecution aggregate.
    public interface IVisitExecutionRepository : IGenericRepository<VisitExecution>
    {
        // Get a VisitExecution by ID.
        Task<VisitExecution> GetByIdAsync(Identifier id);
        
        // Get all VisitExecutions.
        Task<IEnumerable<VisitExecution>> GetAllAsync();
        
        // Add a new VisitExecution.
        Task<VisitExecution> Add(VisitExecution execution);
        
        // Get the last VisitExecution ID for auto-generation.
        Task<Identifier?> GetLastVisitExecutionIdAsync();
        
        // Get all VisitExecutions for a specific Notification.
        Task<IEnumerable<VisitExecution>> GetByNotificationIdAsync(Identifier notificationId);
    }
}
