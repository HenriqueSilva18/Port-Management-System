namespace Application.DTO.StorageArea
{
    public class NoIdStorageAreaDTO
    {
        public string Name { get; set; }
        public string Location { get; set; }
        public string Type { get; set; }
        public int MaximumCapacityTEUs { get; set; }
        public int CurrentOccupancyTEUs { get; set; }
        public List<string>? ServedDockIds { get; set; }
        public Dictionary<string, double>? DockDistances { get; set; }
    }
}