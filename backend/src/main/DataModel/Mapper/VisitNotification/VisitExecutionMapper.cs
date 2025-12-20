using System;
using System.Collections.Generic;
using System.Linq;
using DataModel.Model.VisitNotification;
using Domain.Factory.VisitNotification;
using Domain.Model.VisitNotification;

namespace DataModel.Mapper.VisitNotification
{
    // Mapper responsible for converting between VisitExecution (Domain Aggregate)
    // and VisitExecutionDataModel (Persistence).
    public class VisitExecutionMapper
    {
        private readonly IVisitExecutionFactory _visitExecutionFactory;

        public VisitExecutionMapper(IVisitExecutionFactory visitExecutionFactory)
        {
            _visitExecutionFactory = visitExecutionFactory ?? throw new ArgumentNullException(nameof(visitExecutionFactory));
        }

        // Converts a VisitExecutionDataModel (persistence) to a VisitExecution (domain aggregate).
        public VisitExecution ToDomain(VisitExecutionDataModel dm)
        {
            if (dm == null) return null;

            // Create the aggregate root using the factory
            VisitExecution execution = _visitExecutionFactory.NewVisitExecution(
                dm.Id,
                dm.NotificationId,
                dm.VesselIMO,
                dm.ActualArrivalTime,
                dm.CreatorId
            );

            // Set additional properties that may have changed
            typeof(VisitExecution).GetProperty("Status")?.SetValue(execution, dm.Status);
            typeof(VisitExecution).GetProperty("CreatedAt")?.SetValue(execution, dm.CreatedAt);

            return execution;
        }

        // Converts an enumerable of DataModels to a list of Domain aggregates.
        public IEnumerable<VisitExecution> ToDomain(IEnumerable<VisitExecutionDataModel> dms)
        {
            return dms?.Select(ToDomain).ToList() ?? new List<VisitExecution>();
        }

        // Converts a VisitExecution (domain aggregate) to a VisitExecutionDataModel (persistence).
        public VisitExecutionDataModel ToDataModel(VisitExecution domain)
        {
            if (domain == null) return null;

            // Uses the DataModel's constructor
            return new VisitExecutionDataModel(domain);
        }
    }
}
