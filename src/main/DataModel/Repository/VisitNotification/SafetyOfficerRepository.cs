using Domain.IRepository.VisitNotification;
using Domain.Model.Shared;
using DataModel.Model.VisitNotification; // For SafetyOfficerDataModel
using Microsoft.EntityFrameworkCore;
using System.Linq;
using System.Threading.Tasks;
using System; // For ArgumentException

namespace DataModel.Repository.VisitNotification
{
    public class SafetyOfficerRepository : ISafetyOfficerRepository
    {
        private readonly PiraeusPortContext _context;

        public SafetyOfficerRepository(PiraeusPortContext context)
        {
            _context = context ?? throw new ArgumentNullException(nameof(context));
        }

        // Finds the last (highest) SafetyOfficer ID by sorting descending and taking the first.
        public async Task<Identifier?> GetLastSafetyOfficerIdAsync()
        {
            var lastIdString = await _context.Set<SafetyOfficerDataModel>()
                .OrderByDescending(s => s.Id) // Sorts "SAF0000002" before "SAF0000001"
                .Select(s => s.Id)
                .FirstOrDefaultAsync();

            if (string.IsNullOrEmpty(lastIdString))
            {
                return null; // Table is empty
            }

            // Basic check if the format seems valid before creating Identifier
            if (lastIdString.Length == 10 && lastIdString.StartsWith("SAF")) {
                try {
                    return new Identifier(lastIdString);
                } catch (ArgumentException) {
                    // Log invalid format found in DB
                    Console.WriteLine($"Warning: Invalid SafetyOfficer ID format found in database: {lastIdString}");
                    return null;
                }
            } else {
                // Log invalid format found in DB
                Console.WriteLine($"Warning: Invalid SafetyOfficer ID format found in database: {lastIdString}");
                return null;
            }
        }
    }
}