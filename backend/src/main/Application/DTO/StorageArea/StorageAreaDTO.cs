using Domain.Model.Shared;
using Domain.Model.StorageArea;

namespace Application.DTO.StorageArea
{
    public class StorageAreaDTO
    {
        public string? Id { get; set; }
        public string Name { get; set; }
        public string Location { get; set; }
        public string Type { get; set; }
        public int MaximumCapacityTEUs { get; set; }
        public int CurrentOccupancyTEUs { get; set; }
        public int AvailableCapacityTEUs { get; set; }
        public double OccupancyPercentage { get; set; }
        public List<string>? ServedDockIds { get; set; }
        public Dictionary<string, double>? DockDistances { get; set; }

        public static StorageAreaDTO ToDTO(IStorageArea storageArea)
        {
            return new StorageAreaDTO
            {
                Id = storageArea.Id.Value,
                Name = storageArea.Name,
                Location = storageArea.Location.Value,
                Type = storageArea.Type.ToString(),
                MaximumCapacityTEUs = storageArea.MaximumCapacityTEUs,
                CurrentOccupancyTEUs = storageArea.CurrentOccupancyTEUs,
                AvailableCapacityTEUs = storageArea.GetAvailableCapacity(),
                OccupancyPercentage = storageArea.GetOccupancyPercentage(),
                ServedDockIds = storageArea.ServedDockIds
                    ?.Select(d => d.Value)  
                    .ToList() ?? new List<string>(),

                DockDistances = storageArea.DockDistances
                                    ?.ToDictionary(kvp => kvp.Key.Value, kvp => kvp.Value)
                                ?? new Dictionary<string, double>()
            };
        }

        public static IEnumerable<StorageAreaDTO> ToDTO(IEnumerable<IStorageArea> storageAreas)
        {
            return storageAreas.Select(ToDTO);
        }
    }
}