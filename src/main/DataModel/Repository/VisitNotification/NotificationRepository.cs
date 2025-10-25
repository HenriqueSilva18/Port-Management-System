using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Threading.Tasks;
using DataModel.Mapper.VisitNotification;
using DataModel.Model.VisitNotification;
using DataModel.Model.CargoManifest; // // For ManifestDataModel
using Domain.Factory.VisitNotification;
using Domain.Factory.CargoManifest; // // Needed for NotificationMapper
using Domain.IRepository.VisitNotification;
using Domain.Model.Shared;
using Domain.Model.VisitNotification;
using Domain.Model.Vessel;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Domain.Model.CargoManifest;

namespace DataModel.Repository.VisitNotification
{
    // // Repository for the Notification Aggregate.
    // // Follows the pattern of ColaboratorRepository.cs
    public class NotificationRepository : GenericRepository<Notification>, INotificationRepository
    {
        private readonly NotificationMapper _mapper;
        // // Keep context for complex queries/updates
        private readonly PiraeusPortContext _context;

        // // Constructor receives Factories (via UoW) and creates the Mappers
        public NotificationRepository(
            PiraeusPortContext context,
            INotificationFactory notificationFactory,
            IManifestFactory manifestFactory,
            IManifestEntryFactory manifestEntryFactory)
            : base(context!)
        {
            _context = context; // // Store context locally
            _mapper = new NotificationMapper(notificationFactory, manifestFactory, manifestEntryFactory);
        }

        // // Helper to include all necessary related data for a full Notification aggregate
        private IQueryable<NotificationDataModel> IncludeRelatedData(IQueryable<NotificationDataModel> query)
        {
            return query
                .Include(n => n.SafetyOfficers)
                .Include(n => n.DecisionLog)
                .Include(n => n.Manifests)
                    .ThenInclude(m => m.ManifestEntries); // // Include children of children if needed
        }

        public async Task<IEnumerable<Notification>> GetAllAsync()
        {
            try
            {
                var query = _context.Set<NotificationDataModel>().AsQueryable();
                var dataModels = await IncludeRelatedData(query).ToListAsync();
                return _mapper.ToDomain(dataModels);
            }
            catch (Exception)
            {
                throw;
            }
        }

        public async Task<Notification> GetByIdAsync(Identifier id)
        {
            try
            {
                var query = _context.Set<NotificationDataModel>().AsQueryable();
                var dataModel = await IncludeRelatedData(query)
                    .FirstOrDefaultAsync(n => n.Id == id.Value);
                return _mapper.ToDomain(dataModel);
            }
            catch (Exception)
            {
                throw;
            }
        }

        public async Task<IEnumerable<Notification>> GetByRepresentativeIdAsync(Identifier representativeId)
        {
            try
            {
                var query = _context.Set<NotificationDataModel>()
                    .Where(n => n.RepresentativeId == representativeId.Value);
                var dataModels = await IncludeRelatedData(query).ToListAsync();
                return _mapper.ToDomain(dataModels);
            }
            catch (Exception)
            {
                throw;
            }
        }

        public async Task<IEnumerable<Notification>> GetByOrganizationIdAsync(Identifier organizationId)
        {
            try
            {
                 var query = _context.Set<NotificationDataModel>()
                    .Where(n => n.OrganizationId == organizationId.Value);
                var dataModels = await IncludeRelatedData(query).ToListAsync();
                return _mapper.ToDomain(dataModels);
            }
            catch (Exception)
            {
                throw;
            }
        }

        public async Task<IEnumerable<Notification>> GetByVesselIMOAsync(IMO vesselIMO)
        {
             try
            {
                 var query = _context.Set<NotificationDataModel>()
                    .Where(n => n.VesselIMO == vesselIMO.Value);
                var dataModels = await IncludeRelatedData(query).ToListAsync();
                return _mapper.ToDomain(dataModels);
            }
            catch (Exception)
            {
                throw;
            }
        }

        // // Implementation for criteria-based search
        public async Task<IEnumerable<Notification>> FindByCriteriaAsync(
            Identifier? representativeId = null,
            Identifier? organizationId = null,
            IMO? vesselIMO = null,
            NotificationStatus? status = null,
            DateTime? startDate = null,
            DateTime? endDate = null)
        {
            try
            {
                var query = _context.Set<NotificationDataModel>().AsQueryable();

                if (representativeId != null)
                    query = query.Where(n => n.RepresentativeId == representativeId.Value);
                if (organizationId != null)
                    query = query.Where(n => n.OrganizationId == organizationId.Value);
                if (vesselIMO != null)
                    query = query.Where(n => n.VesselIMO == vesselIMO.Value);
                if (status != null)
                    query = query.Where(n => n.Status == status);
                if (startDate != null)
                    query = query.Where(n => n.ExpectedArrival >= startDate); // // Or another relevant date field
                if (endDate != null)
                    query = query.Where(n => n.ExpectedArrival <= endDate); // // Or another relevant date field

                var dataModels = await IncludeRelatedData(query).ToListAsync();
                return _mapper.ToDomain(dataModels);
            }
            catch (Exception)
            {
                throw;
            }
        }

        // // Adds a new Notification Aggregate.
        // // Does not call SaveChangesAsync, follows the UoW pattern.
        public async Task<Notification> Add(Notification notification)
        {
            try
            {
                // // The Mapper converts the aggregate and its children/VOs
                NotificationDataModel dataModel = _mapper.ToDataModel(notification);

                EntityEntry<NotificationDataModel> entityEntry = await _context.Set<NotificationDataModel>().AddAsync(dataModel);

                // // Note: SaveChanges is not called here. UnitOfWork handles it.
                 // // *** CORRECTION based on previous discussion: Call SaveChanges like ColaboratorRepository ***
                 await _context.SaveChangesAsync();
                 // // *** END CORRECTION ***


                // // Reload the entity to ensure related data FKs are set if needed, though ToDomain might handle it
                // // await entityEntry.ReloadAsync(); // // May not be necessary if ToDomain reconstructs fully

                return _mapper.ToDomain(entityEntry.Entity);
            }
            catch (Exception)
            {
                throw;
            }
        }

        // // Updates a Notification Aggregate.
        // // Calls SaveChangesAsync, following the ColaboratorRepository pattern
        public async Task<Notification> Update(Notification notification, List<string> errorMessages)
        {
             try
            {
                // // Load the existing aggregate with all related data tracked by the context
                var dataModel = await IncludeRelatedData(_context.Set<NotificationDataModel>())
                    .FirstOrDefaultAsync(n => n.Id == notification.Id.Value);

                if (dataModel == null)
                {
                    errorMessages.Add("Notification not found.");
                    return null;
                }

                // // Use the Mapper's helper to update simple properties on the loaded DataModel
                _mapper.UpdateDataModel(dataModel, notification);

                // // --- Handle Collection Updates (EF Core Change Tracker helps here) ---

                // // 1. Safety Officers: Compare domain list with datamodel list
                UpdateRelatedCollection(dataModel.SafetyOfficers, notification.CrewInfo.SafetyOfficers,
                                        dm => dm.Id, // // Assuming Id is PK for DataModel
                                        d => d.GetHashCode(), // // Use VO hashcode for comparison
                                        (d, nId) => new SafetyOfficerDataModel(d, nId), // // Create new DM
                                        (dm, d) => { dm.Name = d.Name; dm.CertificationNumber = d.CertificationNumber; }); // // Update existing DM

                // // 2. Decision Log: Compare domain list with datamodel list
                 UpdateRelatedCollection(dataModel.DecisionLog, notification.DecisionLog,
                                        dm => dm.Id,
                                        d => d.GetHashCode(),
                                        (d, nId) => new DecisionLogEntryDataModel(d, nId),
                                        (dm, d) => { /* VOs are immutable, usually only Add/Remove */ });

                // // 3. Manifests: Compare domain list with datamodel list
                // // This assumes ManifestDataModel has a simple PK (Id) and ManifestMapper exists.
                 UpdateRelatedCollection<ManifestDataModel, Manifest, string>(
                    dataModel.Manifests,
                    notification.Manifests,
                    dm => dm.Id, // // ManifestDataModel PK
                    d => d.Id.Value, // // Manifest Domain ID
                    (d, nId) => new ManifestDataModel(d), // // Create DM (assumes constructor sets NotificationId correctly)
                    (dm, d) => { // // Update existing Manifest DM
                        dm.Description = d.Description;
                        dm.OperationType = d.OperationType;
                        // // Potentially update ManifestEntries here too, though EF might track nested changes
                    });


                // // Mark the root as modified (collections are handled by tracker)
                _context.Entry(dataModel).State = EntityState.Modified;

                await _context.SaveChangesAsync(); // // Follows the ColaboratorRepository pattern

                // // Return the original domain object passed in
                return notification;
            }
            catch (DbUpdateConcurrencyException)
            {
                if (!await NotificationExistsAsync(notification.Id)) { errorMessages.Add("Not found"); return null; }
                else { throw; }
            }
            catch (Exception)
            {
                throw;
            }
        }

        public async Task<bool> NotificationExistsAsync(Identifier id)
        {
            return await _context.Set<NotificationDataModel>().AnyAsync(n => n.Id == id.Value);
        }

        // // Finds the last (highest) Notification ID.
         public async Task<Identifier> GetLastNotificationIdAsync()
        {
            var lastIdString = await _context.Set<NotificationDataModel>()
                .OrderByDescending(m => m.Id)
                .Select(m => m.Id)
                .FirstOrDefaultAsync();

            if (lastIdString == null) return null;
            return new Identifier(lastIdString);
        }

        // // --- Helper for Updating Collections ---
        // // This generic helper simplifies adding/removing items in related collections.
        private void UpdateRelatedCollection<TDataModel, TDomain, TKey>(
            ICollection<TDataModel> dataModelCollection,
            IEnumerable<TDomain> domainCollection,
            Func<TDataModel, TKey> dataModelKeySelector,
            Func<TDomain, TKey> domainKeySelector,
            Func<TDomain, string, TDataModel> createDataModel, // // Needs parent ID
            Action<TDataModel, TDomain> updateDataModel)
            where TDataModel : class
            where TKey : IEquatable<TKey>
        {
            var dataModelItems = dataModelCollection.ToDictionary(dataModelKeySelector);
            var domainItems = domainCollection.ToDictionary(domainKeySelector);
            var parentId = dataModelCollection.OfType<dynamic>().Select(dm => dm.NotificationId).FirstOrDefault(); // // Hacky way to get parent Id


            // // Remove items not in domain list
            var itemsToRemove = dataModelItems.Where(kvp => !domainItems.ContainsKey(kvp.Key)).Select(kvp => kvp.Value).ToList();
            foreach (var item in itemsToRemove)
            {
                 _context.Remove(item); // // Use context to remove
                 // dataModelCollection.Remove(item); // // Don't modify collection directly while iterating keys
            }

             // // Add items not in data model list
            var itemsToAdd = domainItems.Where(kvp => !dataModelItems.ContainsKey(kvp.Key)).Select(kvp => kvp.Value).ToList();
            foreach (var item in itemsToAdd)
            {
                dataModelCollection.Add(createDataModel(item, parentId));
            }

            // // Update items present in both (optional, if entities can change)
             var itemsToUpdate = dataModelItems.Where(kvp => domainItems.ContainsKey(kvp.Key)).ToList();
             foreach (var kvp in itemsToUpdate)
             {
                 updateDataModel(kvp.Value, domainItems[kvp.Key]);
                 _context.Entry(kvp.Value).State = EntityState.Modified; // // Ensure tracker knows
             }
        }
         // // Non-generic overload for simpler VOs like SafetyOfficer, DecisionLogEntry
          private void UpdateRelatedCollection<TDataModel, TDomain>(
            ICollection<TDataModel> dataModelCollection,
            IEnumerable<TDomain> domainCollection,
            Func<TDataModel, long> dataModelKeySelector, // // Assume long PK for simple VOs
            Func<TDomain, int> domainKeySelector,        // // Use HashCode for VO comparison
            Func<TDomain, string, TDataModel> createDataModel,
            Action<TDataModel, TDomain> updateDataModel)
            where TDataModel : class
        {
             // // Simplified: For VOs, often just easier to remove all and add current
             var parentId = dataModelCollection.OfType<dynamic>().Select(dm => dm.NotificationId).FirstOrDefault();
             var itemsToRemove = dataModelCollection.ToList(); // // Get a copy
             foreach(var item in itemsToRemove)
             {
                 _context.Remove(item);
             }
             // dataModelCollection.Clear(); // // Let EF handle removal tracking

             foreach(var item in domainCollection)
             {
                 dataModelCollection.Add(createDataModel(item, parentId));
             }
        }

    }
}