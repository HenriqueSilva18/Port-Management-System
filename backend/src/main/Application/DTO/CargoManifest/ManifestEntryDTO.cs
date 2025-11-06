namespace Application.DTO.CargoManifest
{
    using Domain.Model.CargoManifest;
    
    /// DTO for a ManifestEntry.
    public class ManifestEntryDTO
    {
        // Id
        public string? Id { get; set; }
        
        // ManifestId
        public string? ManifestId { get; set; }
        
        public string Description { get; set; }
        
        // ContainerISO
        public string ContainerISO { get; set; }
        
        // Enum
        public CargoType CargoType { get; set; }
        
        // Position
        public int Bay { get; set; }
        public int Row { get; set; }
        public int Tier { get; set; }
        
        // Default constructor.
        public ManifestEntryDTO() {}
    }
}