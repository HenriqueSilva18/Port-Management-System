using Domain.Model.StorageArea;
using Domain.Model.Shared;

namespace Domain.Factory.StorageArea
{
    public interface IStorageAreaFactory
    {
        Model.StorageArea.StorageArea NewStorageArea(Identifier id, string name, string locationValue, string type, int maximumCapacityTEUs);

        Model.StorageArea.StorageArea RehydrateStorageArea(string idValue, string locationValue, string name, StorageAreaType type, int maximumCapacityTEUs, int currentOccupancyTEUs);
    }
}