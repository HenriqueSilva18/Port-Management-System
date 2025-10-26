using Domain.Model.Shared;
using System.Threading.Tasks;

namespace Domain.IRepository.VisitNotification
{
    // Interface specific to SafetyOfficer data access needs
    public interface ISafetyOfficerRepository
    {
        // Finds the last (highest) SafetyOfficer ID from the persistence.
        Task<Identifier?> GetLastSafetyOfficerIdAsync();
    }
}