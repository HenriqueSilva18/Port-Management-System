using Domain.Model.StorageArea;

namespace Application.DTO.StorageArea
{
    public class StorageAreaDTO
    {
        public long Id { get; set; }
        public string Name { get; set; }
        public string Location { get; set; }
        public string Type { get; set; }
        public int MaximumCapacityTEUs { get; set; }
        public int CurrentOccupancyTEUs { get; set; }
        public int AvailableCapacityTEUs { get; set; }
        public double OccupancyPercentage { get; set; }
        public List<long> ServedDockIds { get; set; }
        public Dictionary<long, double> DockDistances { get; set; }

        public static StorageAreaDTO ToDTO(IStorageArea storageArea)
        {
            return new StorageAreaDTO
            {
                Id = storageArea.Id,
                Name = storageArea.Name,
                Location = storageArea.Location,
                Type = storageArea.Type.ToString(),
                MaximumCapacityTEUs = storageArea.MaximumCapacityTEUs,
                CurrentOccupancyTEUs = storageArea.CurrentOccupancyTEUs,
                AvailableCapacityTEUs = storageArea.GetAvailableCapacity(),
                OccupancyPercentage = storageArea.GetOccupancyPercentage(),
                ServedDockIds = storageArea.ServedDockIds.ToList(),
                DockDistances = new Dictionary<long, double>(storageArea.DockDistances)
            };
        }

        public static IEnumerable<StorageAreaDTO> ToDTO(IEnumerable<IStorageArea> storageAreas)
        {
            return storageAreas.Select(ToDTO);
        }
    }
}