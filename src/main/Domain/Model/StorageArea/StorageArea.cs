namespace Domain.Model.StorageArea
{

    public class StorageArea : IStorageArea
    {
        public long Id { get; private set; }
        public string Name { get; set; }
        public string Location { get; set; }
        public StorageAreaType Type { get; set; }
        public int MaximumCapacityTEUs { get; private set; }
        public int CurrentOccupancyTEUs { get; private set; }
        
        private List<long> _servedDockIds;
        public IReadOnlyList<long> ServedDockIds => _servedDockIds.AsReadOnly();
        
        private Dictionary<long, double> _dockDistances;
        public IReadOnlyDictionary<long, double> DockDistances => _dockDistances;

        public StorageArea(string name, string location, StorageAreaType type, int maximumCapacityTEUs)
        {
            if (string.IsNullOrWhiteSpace(name))
                throw new ArgumentException("Storage area name cannot be null or whitespace.", nameof(name));
            
            if (maximumCapacityTEUs <= 0)
                throw new ArgumentException("Maximum capacity must be greater than zero.", nameof(maximumCapacityTEUs));

            Name = name;
            Location = location;
            Type = type;
            MaximumCapacityTEUs = maximumCapacityTEUs;
            CurrentOccupancyTEUs = 0;
            _servedDockIds = new List<long>();
            _dockDistances = new Dictionary<long, double>();
        }

        public void UpdateCapacity(int newMaximumCapacity)
        {
            if (newMaximumCapacity <= 0)
                throw new ArgumentException("Maximum capacity must be greater than zero.");
            
            if (newMaximumCapacity < CurrentOccupancyTEUs)
                throw new InvalidOperationException(
                    $"Cannot reduce capacity to {newMaximumCapacity} TEUs. Current occupancy is {CurrentOccupancyTEUs} TEUs. " +
                    $"Please reduce occupancy first or set capacity to at least {CurrentOccupancyTEUs} TEUs.");

            MaximumCapacityTEUs = newMaximumCapacity;
        }

        public void UpdateOccupancy(int newOccupancy)
        {
            if (newOccupancy < 0)
                throw new ArgumentException("Occupancy cannot be negative.");
            
            if (newOccupancy > MaximumCapacityTEUs)
                throw new InvalidOperationException(
                    $"Cannot set occupancy to {newOccupancy} TEUs. Maximum capacity is {MaximumCapacityTEUs} TEUs.");

            CurrentOccupancyTEUs = newOccupancy;
        }

        public void AddServedDock(long dockId)
        {
            if (!_servedDockIds.Contains(dockId))
                _servedDockIds.Add(dockId);
        }

        public void RemoveServedDock(long dockId)
        {
            _servedDockIds.Remove(dockId);
            _dockDistances.Remove(dockId);
        }

        public void SetDockDistance(long dockId, double distanceInMeters)
        {
            if (distanceInMeters < 0)
                throw new ArgumentException("Distance cannot be negative.");

            if (!ServesAllDocks() && !_servedDockIds.Contains(dockId))
                throw new InvalidOperationException(
                    $"Cannot set distance for dock {dockId}. This storage area does not serve this dock.");

            _dockDistances[dockId] = distanceInMeters;
        }

        public bool ServesAllDocks()
        {
            return _servedDockIds.Count == 0;
        }

        public bool ServesDock(long dockId)
        {
            return ServesAllDocks() || _servedDockIds.Contains(dockId);
        }

        public int GetAvailableCapacity()
        {
            return MaximumCapacityTEUs - CurrentOccupancyTEUs;
        }

        public double GetOccupancyPercentage()
        {
            return MaximumCapacityTEUs > 0 
                ? (double)CurrentOccupancyTEUs / MaximumCapacityTEUs * 100 
                : 0;
        }
    }
}