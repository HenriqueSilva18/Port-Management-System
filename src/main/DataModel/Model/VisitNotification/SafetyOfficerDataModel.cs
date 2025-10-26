using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Domain.Model.VisitNotification; // For SafetyOfficer domain class

namespace DataModel.Model.VisitNotification
{
    // DataModel representing a SafetyOfficer for persistence.
    // This is "owned" by a NotificationDataModel.
    public class SafetyOfficerDataModel
    {
        // Primary Key (e.g., "SAF1234567")
        // We use the Identifier's value as the PK.
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.None)] // ID provided by application
        public string Id { get; set; }

        public string Name { get; set; }
        public string Nationality { get; set; }

        // --- Foreign Key to link back to the Notification ---
        public string NotificationId { get; set; }
        public virtual NotificationDataModel Notification { get; set; }


        // Default constructor (required by EF Core).
        public SafetyOfficerDataModel() { }

        // Constructor to map from the Domain VO.
        // Requires the parent Notification ID to establish the link.
        public SafetyOfficerDataModel(SafetyOfficer officer, string notificationId)
        {
            Id = officer.Id.Value; // <-- Changed
            Name = officer.Name;
            Nationality = officer.Nationality; // <-- Changed
            NotificationId = notificationId;
        }
    }
}