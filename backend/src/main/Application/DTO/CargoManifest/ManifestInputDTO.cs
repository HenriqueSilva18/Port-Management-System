using Domain.Model.CargoManifest;
using System.Collections.Generic;

namespace Application.DTO.CargoManifest
{
    // DTO de ENTRADA para o Manifest Aggregate Root (usado em POST).
    // Não contém Ids, pois são gerados pelo servidor.
    public class ManifestInputDTO
    {
        // NotificationId (ainda precisamos disto)
        public string? NotificationId { get; set; }
        
        public string Description { get; set; }
        
        // Enum
        public OperationType OperationType { get; set; }
        
        // Lista de DTOs de entrada filhos.
        public List<ManifestEntryInputDTO> ManifestEntries { get; set; }
        
        
        // Default constructor.
        public ManifestInputDTO() 
        {
            ManifestEntries = new List<ManifestEntryInputDTO>();
        }
    }
}