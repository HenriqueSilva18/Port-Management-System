using Domain.Model.Shared;
using System.Threading.Tasks;

namespace Domain.IRepository.VisitNotification
{
    // Interface specific to SafetyOfficer data access needs (even though it's a VO)
    // Primarily used for ID generation in this context.
    public interface ISafetyOfficerRepository // Doesn't need IGenericRepository as it's not an Aggregate Root
    {
        // Finds the last (highest) SafetyOfficer ID from the persistence.
        Task<Identifier?> GetLastSafetyOfficerIdAsync();
    }
}