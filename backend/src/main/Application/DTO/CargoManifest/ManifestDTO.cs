namespace Application.DTO.CargoManifest
{
    using Domain.Model.CargoManifest;
    using System.Collections.Generic;
    using System.Linq;
    
    // DTO for the Manifest Aggregate Root.
    public class ManifestDTO
    {
        // Id
        public string? Id { get; set; }
        
        // NotificationId
        public string? NotificationId { get; set; }
        
        public string Description { get; set; }
        
        // Enum
        public OperationType OperationType { get; set; }
        
        // List of child DTOs.
        public List<ManifestEntryDTO> ManifestEntries { get; set; }
        
        
        // Default constructor.
        public ManifestDTO() 
        {
            ManifestEntries = new List<ManifestEntryDTO>();
        }
        
        // Parameterized constructor.
        public ManifestDTO(string id, string notificationId, string description, OperationType operationType)
        {
            this.Id = id;
            this.NotificationId = notificationId;
            this.Description = description;
            this.OperationType = operationType;
            this.ManifestEntries = new List<ManifestEntryDTO>();
        }

        // --- Static Mappers ---
        
        // Converts a Manifest domain object to a ManifestDTO.
        static public ManifestDTO ToDTO(Manifest manifest) 
        {
            // 1. Map the aggregate root properties
            ManifestDTO manifestDTO = new ManifestDTO(
                manifest.Id.Value, 
                manifest.NotificationId.Value, 
                manifest.Description, 
                manifest.OperationType
            );

            // 2. Map the child entity list
            foreach(ManifestEntry entry in manifest.ManifestEntries) 
            {
                var entryDTO = new ManifestEntryDTO
                {
                    Id = entry.Id.Value,
                    ManifestId = entry.ManifestId.Value,
                    Description = entry.Description,
                    ContainerISO = entry.ContainerISO.Value,
                    CargoType = entry.CargoType,
                    Bay = entry.Position.Bay,
                    Row = entry.Position.Row,
                    Tier = entry.Position.Tier
                };
                manifestDTO.ManifestEntries.Add(entryDTO);
            }

            return manifestDTO;
        }
        
        // Converts an enumerable of Manifest domain objects to a list of ManifestDTOs.
        static public IEnumerable<ManifestDTO> ToDTO(IEnumerable<Manifest> manifests)
        {
            List<ManifestDTO> manifestDTOs = new List<ManifestDTO>();

            foreach(Manifest manifest in manifests) 
            {
                ManifestDTO manifestDTO = ToDTO(manifest);
                manifestDTOs.Add(manifestDTO);
            }

            return manifestDTOs;
        }
    }
}