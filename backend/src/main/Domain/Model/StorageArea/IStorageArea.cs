using System.Collections.Generic;
using Domain.Model.Shared;

namespace Domain.Model.StorageArea
{
    public interface IStorageArea
    {
        Identifier Id { get; }
        string Name { get; set; }
        Location Location { get; set; }
        StorageAreaType Type { get; set; }
        int MaximumCapacityTEUs { get; }
        int CurrentOccupancyTEUs { get; }
        IReadOnlyList<Identifier> ServedDockIds { get; }
        IReadOnlyDictionary<Identifier, double> DockDistances { get; }

        bool UpdateCapacity(int newMaximumCapacity);
        bool UpdateOccupancy(int newOccupancy);
        void AddServedDock(long dockId);
        void RemoveServedDock(long dockId);
        void SetDockDistance(long dockId, double distanceInMeters);
        bool ServesAllDocks();
        bool ServesDock(long dockId);
        int GetAvailableCapacity();
        double GetOccupancyPercentage();
        double? GetDockDistance(Identifier dockId);
    }
}