using System;
using System.Collections.Generic;
using System.Linq;
using DataModel.Model.VisitNotification;
using Domain.Model.VisitNotification;
using Domain.Model.Shared; // For Identifier

namespace DataModel.Mapper.VisitNotification
{ // <-- CORRIGIDO: Removido 'AN' daqui
    // Mapper responsible for converting between DecisionLogEntry (Domain VO)
    // and DecisionLogEntryDataModel (Persistence).
    public class DecisionLogEntryMapper
    {
        // Converts a DecisionLogEntryDataModel to a DecisionLogEntry domain object.
        public DecisionLogEntry ToDomain(DecisionLogEntryDataModel dm)
        {
            if (dm == null) return null;
            // Reconstruct the Identifier VO for officerId
            Identifier officerId = new Identifier(dm.OfficerId);
            // CORREÇÃO: Assegurar que ReasonOrDockInfo null é tratado
            return new DecisionLogEntry(dm.Timestamp, officerId, dm.DecisionOutcome, dm.ReasonOrDockInfo ?? string.Empty);
        }

        // Converts an enumerable of DataModels to a list of Domain VOs.
        public IEnumerable<DecisionLogEntry> ToDomain(IEnumerable<DecisionLogEntryDataModel> dms)
        {
            return dms?.Select(ToDomain).ToList() ?? new List<DecisionLogEntry>();
        }

        // Converts a DecisionLogEntry domain VO to a DecisionLogEntryDataModel.
        // Requires the parent Notification ID to link the data model.
        public DecisionLogEntryDataModel ToDataModel(DecisionLogEntry domain, string notificationId)
        {
            if (domain == null) return null;
            return new DecisionLogEntryDataModel(domain, notificationId);
        }
    }
}