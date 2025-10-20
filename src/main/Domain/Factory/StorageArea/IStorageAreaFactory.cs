using Domain.Model.StorageArea;
using Domain.Model.Shared;

namespace Domain.Factory.StorageArea
{
    public interface IStorageAreaFactory
    {
        Model.StorageArea.StorageArea NewStorageArea(string name, string locationValue, StorageAreaType type, int maximumCapacityTEUs);

        Model.StorageArea.StorageArea RehydrateStorageArea(string idValue, string locationValue, string name, StorageAreaType type, int maximumCapacityTEUs, int currentOccupancyTEUs);
    }
}