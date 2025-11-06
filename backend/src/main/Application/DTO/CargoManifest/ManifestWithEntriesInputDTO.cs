using System.Collections.Generic;
using Domain.Model.CargoManifest; // For OperationType

namespace Application.DTO.CargoManifest
{
    // Input DTO representing a Manifest and its Entries, used during Notification creation.
    // Does not contain server-generated IDs.
    public class ManifestWithEntriesInputDTO
    {
        public string Description { get; set; }
        public OperationType OperationType { get; set; } // UNLOADING = 0, LOADING = 1
        public List<ManifestEntryInputDTO> ManifestEntries { get; set; }

        public ManifestWithEntriesInputDTO()
        {
            ManifestEntries = new List<ManifestEntryInputDTO>();
        }
    }
}