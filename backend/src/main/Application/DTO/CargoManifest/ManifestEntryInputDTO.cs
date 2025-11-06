using Domain.Model.CargoManifest;

namespace Application.DTO.CargoManifest
{
    /// DTO de ENTRADA para um ManifestEntry (usado em POST).
    /// Não contém Ids, pois são gerados pelo servidor.
    public class ManifestEntryInputDTO
    {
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
        public ManifestEntryInputDTO() {}
    }
}