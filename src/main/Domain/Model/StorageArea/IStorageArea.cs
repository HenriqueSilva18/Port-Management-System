using System.Collections.Generic;

namespace Domain.Model.StorageArea
{
    public interface IStorageArea : IAggregateRoot
    {
        long Id { get; }
        string Name { get; set; }
        string Location { get; set; }
        StorageAreaType Type { get; set; }
        int MaximumCapacityTEUs { get; }
        int CurrentOccupancyTEUs { get; }
        IReadOnlyList<long> ServedDockIds { get; }
        IReadOnlyDictionary<long, double> DockDistances { get; }

        void UpdateCapacity(int newMaximumCapacity);
        void UpdateOccupancy(int newOccupancy);
        void AddServedDock(long dockId);
        void RemoveServedDock(long dockId);
        void SetDockDistance(long dockId, double distanceInMeters);
        bool ServesAllDocks();
        bool ServesDock(long dockId);
        int GetAvailableCapacity();
        double GetOccupancyPercentage();
    }
}