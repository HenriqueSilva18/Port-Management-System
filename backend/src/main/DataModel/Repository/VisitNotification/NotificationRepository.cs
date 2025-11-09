using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Threading.Tasks;
using DataModel.Mapper.VisitNotification;
using DataModel.Model.VisitNotification;
using Domain.Factory.VisitNotification;
using Domain.IRepository.VisitNotification;
using Domain.Model.Shared;
using Domain.Model.VisitNotification;
using Domain.Model.Vessel;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;

namespace DataModel.Repository.VisitNotification
{
    public class NotificationRepository : GenericRepository<Notification>, INotificationRepository
    {
        private readonly NotificationMapper _mapper;
        private readonly PiraeusPortContext _context;
        private readonly SafetyOfficerMapper _soMapper;
        private readonly DecisionLogEntryMapper _dlMapper;

        public NotificationRepository(
            PiraeusPortContext context,
            INotificationFactory notificationFactory)
            : base(context!)
        {
            _context = context;
            _mapper = new NotificationMapper(notificationFactory);
            _soMapper = new SafetyOfficerMapper();
            _dlMapper = new DecisionLogEntryMapper();
        }

        public async Task<Notification> GetByIdAsync(Identifier id)
        {
            var dataModel = await _context.Set<NotificationDataModel>()
                .Include(n => n.SafetyOfficers)
                .Include(n => n.DecisionLog)
                .FirstOrDefaultAsync(n => n.Id == id.Value);

            return dataModel == null ? null : _mapper.ToDomain(dataModel);
        }

        public async Task<IEnumerable<Notification>> GetAllAsync()
        {
            var dataModels = await _context.Set<NotificationDataModel>()
                .Include(n => n.SafetyOfficers)
                .Include(n => n.DecisionLog)
                .ToListAsync();
            return _mapper.ToDomain(dataModels);
        }
        
        public async Task<Notification> Add(Notification notification)
        {
            var dataModel = _mapper.ToDataModel(notification);
            EntityEntry<NotificationDataModel> entry = _context.Set<NotificationDataModel>().Add(dataModel);
            await Task.CompletedTask;
            return _mapper.ToDomain(entry.Entity);
        }

        public async Task<Notification> Update(Notification notification, List<string> errorMessages)
        {
            var notifDM = await _context.Set<NotificationDataModel>()
                .Include(n => n.SafetyOfficers)
                .Include(n => n.DecisionLog)
                .FirstOrDefaultAsync(e => e.Id == notification.Id.Value);

            if (notifDM == null)
            {
                errorMessages.Add("Notification not found for update.");
                return null;
            }

            // 1. This method updates the parent properties (Status, AssignedDock, etc.)
            //    We will fix a bug in this method in Step 2.
            _mapper.UpdateDataModel(notifDM, notification);
            _context.Entry(notifDM).State = EntityState.Modified;

            // --- 2. THIS IS THE FIX ---
            // Manually synchronize the child DecisionLog collection

            // Get the Timestamps of the log entries we ALREADY have in the database
            // Using Timestamp as the unique key
            var existingLogTimestamps = notifDM.DecisionLog
                .Select(dl => dl.Timestamp)
                .ToHashSet();

            // Find any new log entries from the domain model
            var newLogEntries = notification.DecisionLog
                .Where(domainLog => !existingLogTimestamps.Contains(domainLog.Timestamp));

            // Map and add the new entries to the DataModel's collection
            foreach (var newDomainLog in newLogEntries)
            {
                // CORRECTED LINE: Pass the notifDM.Id as the second argument
                var newLogDataModel = _dlMapper.ToDataModel(newDomainLog, notifDM.Id);

                // Now we can just add it to the collection.
                // EF Core's change tracker will see this as a new entity to be inserted.
                notifDM.DecisionLog.Add(newLogDataModel);
            }
            // --- END OF FIX ---

            return notification;
        }
        
        public async Task<IEnumerable<Notification>> GetByRepresentativeIdAsync(Identifier representativeId)
        {
            var dataModels = await _context.Set<NotificationDataModel>()
                 .Where(n => n.RepresentativeId == representativeId.Value)
                 .Include(n => n.SafetyOfficers)
                 .Include(n => n.DecisionLog)
                 .ToListAsync();
            return _mapper.ToDomain(dataModels);
        }

        public async Task<IEnumerable<Notification>> GetByOrganizationIdAsync(Identifier organizationId)
         {
              var dataModels = await _context.Set<NotificationDataModel>()
                 .Where(n => n.OrganizationId == organizationId.Value)
                 .Include(n => n.SafetyOfficers)
                 .Include(n => n.DecisionLog)
                 .ToListAsync();
             return _mapper.ToDomain(dataModels);
         }
         public async Task<IEnumerable<Notification>> GetByVesselIMOAsync(IMO vesselIMO)
         {
              var dataModels = await _context.Set<NotificationDataModel>()
                 .Where(n => n.VesselIMO == vesselIMO.Value)
                 .Include(n => n.SafetyOfficers)
                 .Include(n => n.DecisionLog)
                 .ToListAsync();
             return _mapper.ToDomain(dataModels);
         }
         
        public async Task<IEnumerable<Notification>> FindByCriteriaAsync(
            CitizenId? representativeId = null,
            Identifier? organizationId = null,
            IMO? vesselIMO = null,
            NotificationStatus? status = null,
            DateTime? startDate = null,
            DateTime? endDate = null)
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
                query = query.Where(n => n.ExpectedArrival >= startDate.Value);
            if (endDate != null)
            {
                var inclusiveEndDate = endDate.Value;
                if (inclusiveEndDate.TimeOfDay == TimeSpan.Zero)
                {
                    inclusiveEndDate = inclusiveEndDate.AddDays(1);
                }
                
                query = query.Where(n => n.ExpectedArrival < inclusiveEndDate);
            }

            var dataModels = await query
                .Include(n => n.SafetyOfficers)
                .Include(n => n.DecisionLog)
                .ToListAsync();

            return _mapper.ToDomain(dataModels);
        }

        public async Task<bool> NotificationExistsAsync(Identifier id)
        {
            return await _context.Set<NotificationDataModel>().AnyAsync(e => e.Id == id.Value);
        }

        public async Task<Identifier?> GetLastNotificationIdAsync()
        {
            var lastIdString = await _context.Set<NotificationDataModel>()
                .OrderByDescending(n => n.Id)
                .Select(n => n.Id)
                .FirstOrDefaultAsync();

            if (string.IsNullOrEmpty(lastIdString)) return null;

            if (lastIdString.Length == 10 && lastIdString.StartsWith("VNF")) {
                 try { return new Identifier(lastIdString); }
                 catch (ArgumentException) { return null; }
            } else {
                 return null;
            }
        }
    }
}