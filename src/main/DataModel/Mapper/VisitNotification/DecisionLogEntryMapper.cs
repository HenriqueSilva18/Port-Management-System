using System;
using System.Collections.Generic;
using System.Linq;
using DataModel.Model.VisitNotification;
using Domain.Model.VisitNotification;
using Domain.Model.Shared;

namespace DataModel.Mapper.VisitNotification
{ 
    public class DecisionLogEntryMapper
    {
        // Converts a DecisionLogEntryDataModel to a DecisionLogEntry domain object.
        public DecisionLogEntry ToDomain(DecisionLogEntryDataModel dm)
        {
            if (dm == null) return null;
            CitizenId officerId = new CitizenId(dm.OfficerId);
            return new DecisionLogEntry(dm.Timestamp, officerId, dm.DecisionOutcome, dm.ReasonOrDockInfo ?? string.Empty);
        }

        // Converts an enumerable of DataModels to a list of Domain VOs.
        public IEnumerable<DecisionLogEntry> ToDomain(IEnumerable<DecisionLogEntryDataModel> dms)
        {
            return dms?.Select(ToDomain).ToList() ?? new List<DecisionLogEntry>();
        }

        // Converts a DecisionLogEntry domain VO to a DecisionLogEntryDataModel.
        public DecisionLogEntryDataModel ToDataModel(DecisionLogEntry domain, string notificationId)
        {
            if (domain == null) return null;
            return new DecisionLogEntryDataModel(domain, notificationId);
        }
    }
}