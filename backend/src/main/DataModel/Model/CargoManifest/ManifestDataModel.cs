using Domain.Model.CargoManifest;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Linq;

namespace DataModel.Model.CargoManifest
{
    // DataModel for the Manifest aggregate root.
    public class ManifestDataModel
    {
        // Primary Key. Stores the string value from the Identifier VO.
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.None)] // Tell EF Core we provide the ID
        public string Id { get; set; }
        
        // Flattened value from the NotificationId (Identifier VO).
        public string NotificationId { get; set; }

        public string Description { get; set; }
        
        // Stores the enum value.
        public OperationType OperationType { get; set; }
        
        // Collection of child entries (one-to-many relationship).
        public virtual ICollection<ManifestEntryDataModel> ManifestEntries { get; set; }
        
        // Default constructor.
        public ManifestDataModel()
        {
            ManifestEntries = new HashSet<ManifestEntryDataModel>();
        }
        
        // Constructor to map from the Domain aggregate.
        public ManifestDataModel(Manifest manifest)
        {
            Id = manifest.Id.Value;
            NotificationId = manifest.NotificationId.Value;
            Description = manifest.Description;
            OperationType = manifest.OperationType;
            
            // Map the child collection
            ManifestEntries = manifest.ManifestEntries
                .Select(entry => new ManifestEntryDataModel(entry))
                .ToHashSet();
        }
    }
}