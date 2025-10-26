using Domain.IRepository.VisitNotification;
using Domain.Model.Shared;
using DataModel.Model.VisitNotification; // For SafetyOfficerDataModel
using Microsoft.EntityFrameworkCore;
using System.Linq;
using System.Threading.Tasks;
using System;

namespace DataModel.Repository.VisitNotification
{
    public class SafetyOfficerRepository : ISafetyOfficerRepository
    {
        private readonly PiraeusPortContext _context;

        public SafetyOfficerRepository(PiraeusPortContext context)
        {
            _context = context ?? throw new ArgumentNullException(nameof(context));
        }
        
        public async Task<Identifier?> GetLastSafetyOfficerIdAsync()
        {
            var lastIdString = await _context.Set<SafetyOfficerDataModel>()
                .OrderByDescending(s => s.Id)
                .Select(s => s.Id)
                .FirstOrDefaultAsync();

            if (string.IsNullOrEmpty(lastIdString))
            {
                return null;
            }
            
            if (lastIdString.Length == 10 && lastIdString.StartsWith("SAF")) {
                try {
                    return new Identifier(lastIdString);
                } catch (ArgumentException) {
                    Console.WriteLine($"Warning: Invalid SafetyOfficer ID format found in database: {lastIdString}");
                    return null;
                }
            } else {
                Console.WriteLine($"Warning: Invalid SafetyOfficer ID format found in database: {lastIdString}");
                return null;
            }
        }
    }
}