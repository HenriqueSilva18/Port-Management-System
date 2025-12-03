using Domain.Model.VisitNotification;
using System;

namespace Domain.Factory.VisitNotification
{
    // Factory interface for creating VisitExecution aggregates.
    public interface IVisitExecutionFactory
    {
        VisitExecution NewVisitExecution(
            string id,
            string notificationId,
            string vesselIMO,
            DateTime actualArrivalTime,
            string creatorId);
    }
}
