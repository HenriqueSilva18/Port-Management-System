using Domain.Model.VisitNotification;
using Domain.Model.Shared;
using Domain.Model.Vessel;
using System;

namespace Domain.Factory.VisitNotification
{
    // Factory implementation for creating VisitExecution aggregates.
    public class VisitExecutionFactory : IVisitExecutionFactory
    {
        public VisitExecution NewVisitExecution(
            string id,
            string notificationId,
            string vesselIMO,
            DateTime actualArrivalTime,
            string creatorId)
        {
            // Convert string parameters to Value Objects
            var executionId = new Identifier(id);
            var notifId = new Identifier(notificationId);
            var imo = new IMO(vesselIMO);
            var creator = new CitizenId(creatorId);

            // Create and return the aggregate
            return new VisitExecution(
                executionId,
                notifId,
                imo,
                actualArrivalTime,
                creator);
        }
    }
}
