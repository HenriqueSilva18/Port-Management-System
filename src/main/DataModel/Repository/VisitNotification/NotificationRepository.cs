using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Threading.Tasks;
using DataModel.Mapper.VisitNotification;
using DataModel.Model.VisitNotification;
using Domain.Factory.VisitNotification;
// No longer need Manifest factories
using Domain.IRepository.VisitNotification;
using Domain.Model.Shared;
using Domain.Model.VisitNotification;
using Domain.Model.Vessel;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
// No longer need Manifest domain models

namespace DataModel.Repository.VisitNotification
{
    // Repository for the Notification Aggregate.
    public class NotificationRepository : GenericRepository<Notification>, INotificationRepository
    {
        private readonly NotificationMapper _mapper;
        // Keep context for complex queries/updates
        private readonly PiraeusPortContext _context;
        private readonly SafetyOfficerMapper _soMapper; // Helper mapper
        private readonly DecisionLogEntryMapper _dlMapper; // CORRIGIDO: Added DecisionLogMapper

        // CORRIGIDO: Constructor receives Factories (via UoW) and creates the Mappers
        // Removed ManifestFactory dependencies
        public NotificationRepository(
            PiraeusPortContext context,
            INotificationFactory notificationFactory)
            : base(context!)
        {
            _context = context;
            // Create the necessary mapper
            _mapper = new NotificationMapper(notificationFactory);
            _soMapper = new SafetyOfficerMapper();
            _dlMapper = new DecisionLogEntryMapper(); // CORRIGIDO: Initialize DecisionLogMapper
        }

        public async Task<IEnumerable<Notification>> GetAllAsync()
        {
            try
            {
                var dataModels = await _context.Set<NotificationDataModel>()
                    .Include(n => n.SafetyOfficers) // Load child VOs
                    .Include(n => n.DecisionLog)  // Load child VOs
                    .AsNoTracking() // Use AsNoTracking for read-only queries
                    .ToListAsync();

                return _mapper.ToDomain(dataModels);
            }
            catch (Exception ex)
            {
                 // TODO: Log exception
                throw; // Re-throw for higher layers to handle
            }
        }

        public async Task<Notification> GetByIdAsync(Identifier id)
        {
            try
            {
                var dataModel = await _context.Set<NotificationDataModel>()
                    .Include(n => n.SafetyOfficers) // Load child VOs
                    .Include(n => n.DecisionLog)  // Load child VOs
                    // No AsNoTracking here if we might update later in the same context
                    .FirstOrDefaultAsync(n => n.Id == id.Value);

                return _mapper.ToDomain(dataModel);
            }
             catch (Exception ex)
            {
                 // TODO: Log exception
                throw;
            }
        }

        // (Implement other 'GetBy' methods similarly, with Includes and AsNoTracking)

        public async Task<IEnumerable<Notification>> GetByRepresentativeIdAsync(Identifier representativeId)
        {
             var dataModels = await _context.Set<NotificationDataModel>()
                .Include(n => n.SafetyOfficers)
                .Include(n => n.DecisionLog)
                .Where(n => n.RepresentativeId == representativeId.Value)
                 .AsNoTracking()
                .ToListAsync();
            return _mapper.ToDomain(dataModels);
        }

        public async Task<IEnumerable<Notification>> GetByOrganizationIdAsync(Identifier organizationId)
        {
            var dataModels = await _context.Set<NotificationDataModel>()
                .Include(n => n.SafetyOfficers)
                .Include(n => n.DecisionLog)
                .Where(n => n.OrganizationId == organizationId.Value)
                 .AsNoTracking()
                .ToListAsync();
            return _mapper.ToDomain(dataModels);
        }

        public async Task<IEnumerable<Notification>> GetByVesselIMOAsync(IMO vesselIMO)
        {
            var dataModels = await _context.Set<NotificationDataModel>()
                .Include(n => n.SafetyOfficers)
                .Include(n => n.DecisionLog)
                .Where(n => n.VesselIMO == vesselIMO.Value)
                 .AsNoTracking()
                .ToListAsync();
            return _mapper.ToDomain(dataModels);
        }

        public async Task<IEnumerable<Notification>> FindByCriteriaAsync(
            Identifier? representativeId = null, Identifier? organizationId = null, IMO? vesselIMO = null,
            NotificationStatus? status = null, DateTime? startDate = null, DateTime? endDate = null)
        {
            var query = _context.Set<NotificationDataModel>()
                .Include(n => n.SafetyOfficers)
                .Include(n => n.DecisionLog)
                .AsQueryable();

            if (representativeId != null)
                query = query.Where(n => n.RepresentativeId == representativeId.Value);
            if (organizationId != null)
                query = query.Where(n => n.OrganizationId == organizationId.Value);
            if (vesselIMO != null)
                query = query.Where(n => n.VesselIMO == vesselIMO.Value);
            if (status != null)
                query = query.Where(n => n.Status == status);
            if (startDate != null)
                // Ensure date comparison logic is correct based on requirements
                query = query.Where(n => n.ExpectedArrival >= startDate.Value.Date);
            if (endDate != null)
                query = query.Where(n => n.ExpectedDeparture <= endDate.Value.Date.AddDays(1).AddTicks(-1)); // Inclusive end date

            var dataModels = await query.AsNoTracking().ToListAsync();
            return _mapper.ToDomain(dataModels);
        }

        // Adds a new Notification aggregate to the repository.
        public async Task<Notification> Add(Notification notification)
        {
             try
            {
                var existing = await _context.Set<NotificationDataModel>()
                                     .AnyAsync(n => n.Id == notification.Id.Value);
                if (existing)
                {
                    // Or handle as an update? Depends on requirements.
                    throw new InvalidOperationException($"Notification with ID {notification.Id.Value} already exists.");
                }

                // Map to DataModel (this will also map child collections via constructor)
                var dataModel = _mapper.ToDataModel(notification);

                // Add the aggregate root
                _context.Set<NotificationDataModel>().Add(dataModel);

                // EF Core Change Tracking handles owned entities (SafetyOfficers, DecisionLog) added via constructor.

                await _context.SaveChangesAsync();

                return notification; // Return the original domain object
            }
             catch (Exception ex)
            {
                 // TODO: Log exception
                throw;
            }
        }

        // Updates an existing Notification aggregate.
        public async Task<Notification> Update(Notification notification, List<string> errorMessages)
        {
            try
            {
                // 1. Load the existing data from DB, including all owned children
                var dataModel = await _context.Set<NotificationDataModel>()
                    .Include(n => n.SafetyOfficers)
                    .Include(n => n.DecisionLog)
                    .FirstOrDefaultAsync(n => n.Id == notification.Id.Value);

                if (dataModel == null)
                {
                    errorMessages.Add($"Notification with ID {notification.Id.Value} not found for update.");
                    return null;
                }

                // 2. Update the root properties using the mapper
                _mapper.UpdateDataModel(dataModel, notification);

                // --- 3. CORRIGIDO: Update SafetyOfficers collection ---
                UpdateSafetyOfficers(dataModel, notification);

                // --- 4. CORRIGIDO: Update DecisionLog collection (Append-Only) ---
                UpdateDecisionLog(dataModel, notification);

                // 5. Mark the root as modified (EF Core might do this automatically, but explicit is safer)
                 _context.Entry(dataModel).State = EntityState.Modified;

                await _context.SaveChangesAsync();

                return notification; // Return the updated domain object
            }
            catch (DbUpdateConcurrencyException ex)
            {
                 // TODO: Log concurrency exception ex
                 errorMessages.Add("The notification was modified by another user. Please reload and try again.");
                // Optionally reload the entity to show current values
                var entry = ex.Entries.Single();
                await entry.ReloadAsync();
                return null; // Indicate failure due to concurrency
            }
             catch (Exception ex)
            {
                 // TODO: Log general exception ex
                 errorMessages.Add($"An error occurred while updating the notification: {ex.Message}");
                throw; // Re-throw for global error handling
            }
        }

        // --- Helper method to update Safety Officers ---
        private void UpdateSafetyOfficers(NotificationDataModel dataModel, Notification domain)
        {
            var existingOfficers = dataModel.SafetyOfficers.ToDictionary(so => so.Id);
            var currentOfficers = domain.CrewInfo.SafetyOfficers.ToDictionary(so => so.Id.Value);

            // Remove officers not present in the domain model anymore
            foreach (var existingId in existingOfficers.Keys)
            {
                if (!currentOfficers.ContainsKey(existingId))
                {
                    _context.Remove(existingOfficers[existingId]);
                }
            }

            // Add new officers or update existing ones
            foreach (var domainOfficer in domain.CrewInfo.SafetyOfficers)
            {
                if (existingOfficers.TryGetValue(domainOfficer.Id.Value, out var existingOfficerDM))
                {
                    // Update existing DataModel from Domain VO properties
                    existingOfficerDM.Name = domainOfficer.Name;
                    existingOfficerDM.Nationality = domainOfficer.Nationality;
                     _context.Entry(existingOfficerDM).State = EntityState.Modified;
                }
                else
                {
                    // Add new DataModel
                    dataModel.SafetyOfficers.Add(_soMapper.ToDataModel(domainOfficer, dataModel.Id));
                     // EF Core will mark the new one as Added automatically when attached to the collection
                }
            }
        }

         // --- Helper method to update Decision Log (Append-Only) ---
         private void UpdateDecisionLog(NotificationDataModel dataModel, Notification domain)
         {
             // Get the log entries already persisted
             // Using HashSet for efficient lookups based on Value Object equality
             var existingLogEntries = dataModel.DecisionLog
                 .Select(dm => _dlMapper.ToDomain(dm)) // Convert DM to Domain VO for comparison
                 .ToHashSet();

             // Add only the domain log entries that don't exist in the persisted logs
             foreach (var domainEntry in domain.DecisionLog)
             {
                 if (!existingLogEntries.Contains(domainEntry))
                 {
                     // Add the new log entry DataModel
                     dataModel.DecisionLog.Add(_dlMapper.ToDataModel(domainEntry, dataModel.Id));
                      // EF Core marks as Added
                 }
             }
             // We never remove log entries in this approach
         }


        public async Task<bool> NotificationExistsAsync(Identifier id)
        {
            return await _context.Set<NotificationDataModel>().AnyAsync(e => e.Id == id.Value);
        }

        // Finds the last (highest) Notification ID for incremental generation.
        public async Task<Identifier?> GetLastNotificationIdAsync() // Return nullable Identifier
        {
            var lastIdString = await _context.Set<NotificationDataModel>()
                .OrderByDescending(n => n.Id) // Assumes string sorting works (e.g., "VNF0000002" > "VNF0000001")
                .Select(n => n.Id)
                .FirstOrDefaultAsync();

            if (string.IsNullOrEmpty(lastIdString))
            {
                return null; // Table is empty
            }

            // Basic check if the format seems valid before creating Identifier
            if (lastIdString.Length == 10 && lastIdString.StartsWith("VNF")) {
                 try {
                      return new Identifier(lastIdString);
                 } catch (ArgumentException) {
                      // Log invalid format found in DB
                      return null;
                 }
            } else {
                 // Log invalid format found in DB
                 return null;
            }
        }
    }
}