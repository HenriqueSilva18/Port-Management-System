using DataModel.Model.VisitNotification;
using Domain.Model.VisitNotification;
using System.Collections.Generic;
using System.Linq;

namespace DataModel.Mapper.VisitNotification
{
    // // Mapper responsible for converting between SafetyOfficer (Domain VO)
    // // and SafetyOfficerDataModel (Persistence).
    public class SafetyOfficerMapper
    {
        // // Converts a SafetyOfficerDataModel to a SafetyOfficer domain object.
        // // Does not need a factory as SafetyOfficer has a public constructor.
        public SafetyOfficer ToDomain(SafetyOfficerDataModel dm)
        {
            if (dm == null) return null;
            return new SafetyOfficer(dm.Name, dm.CertificationNumber);
        }

        // // Converts an enumerable of DataModels to a list of Domain VOs.
        public IEnumerable<SafetyOfficer> ToDomain(IEnumerable<SafetyOfficerDataModel> dms)
        {
            return dms?.Select(ToDomain).ToList() ?? new List<SafetyOfficer>();
        }

        // // Converts a SafetyOfficer domain VO to a SafetyOfficerDataModel.
        // // Requires the parent Notification ID to link the data model.
        public SafetyOfficerDataModel ToDataModel(SafetyOfficer domain, string notificationId)
        {
            if (domain == null) return null;
            return new SafetyOfficerDataModel(domain, notificationId);
        }
    }
}