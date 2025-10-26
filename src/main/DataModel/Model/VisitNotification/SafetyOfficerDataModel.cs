using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Domain.Model.VisitNotification; 

namespace DataModel.Model.VisitNotification
{
    // DataModel representing a SafetyOfficer for persistence.
    public class SafetyOfficerDataModel
    {
        // Primary Key
        public string Id { get; set; }

        public string Name { get; set; }
        public string Nationality { get; set; }

        // --- Foreign Key to link back to the Notification ---
        public string NotificationId { get; set; }
        public virtual NotificationDataModel Notification { get; set; }


        // Default constructor (required by EF Core).
        public SafetyOfficerDataModel() { }

        // Constructor to map from the Domain VO.
        public SafetyOfficerDataModel(SafetyOfficer officer, string notificationId)
        {
            Id = officer.Id.Value;
            Name = officer.Name;
            Nationality = officer.Nationality;
            NotificationId = notificationId;
        }
    }
}