using Domain.Model.CargoManifest;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace DataModel.Model.CargoManifest
{
    // DataModel for the ManifestEntry entity.
    public class ManifestEntryDataModel
    {
        // Primary Key. Stores the string value from the Identifier VO.
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.None)] // Tell EF Core we provide the ID
        public string Id { get; set; }

        public string Description { get; set; }
        
        // Flattened value from the ContainerISO VO.
        public string ContainerISO { get; set; }
        
        // Stores the enum value.
        public CargoType CargoType { get; set; }

        // --- Flattened properties from Position VO ---
        public int Bay { get; set; }
        public int Row { get; set; }
        public int Tier { get; set; }
        
        // --- Foreign Key for the relationship ---
        
        // Foreign Key to the parent ManifestDataModel.
        public string ManifestId { get; set; }
        
        // Navigation property to the parent.
        public virtual ManifestDataModel Manifest { get; set; }
        
        // Default constructor.
        public ManifestEntryDataModel() {}
        
        // Constructor to map from the Domain model.
        public ManifestEntryDataModel(ManifestEntry entry)
        {
            Id = entry.Id.Value;
            Description = entry.Description;
            ContainerISO = entry.ContainerISO.Value;
            CargoType = entry.CargoType;
            Bay = entry.Position.Bay;
            Row = entry.Position.Row;
            Tier = entry.Position.Tier;
            ManifestId = entry.ManifestId.Value;
        }
    }
}