using Domain.Model.Shared;
using Domain.Model.StorageArea;

namespace Domain.Factory.StorageArea
{
    public class StorageAreaFactory : IStorageAreaFactory
    {
        public Model.StorageArea.StorageArea NewStorageArea(
            Identifier id,
            string name,
            string locationValue,
            string arg_type,
            int maximumCapacityTEUs)
        {
            if (!Enum.TryParse<StorageAreaType>(arg_type, true, out var type))
                throw new ArgumentException($"Invalid storage area type: {arg_type}");

            return new Model.StorageArea.StorageArea(id.Value, locationValue, name, type, maximumCapacityTEUs);
        }

        public Model.StorageArea.StorageArea RehydrateStorageArea(
            string idValue,
            string locationValue,
            string name,
            StorageAreaType type,
            int maximumCapacityTEUs,
            int currentOccupancyTEUs)
        {
            var storageArea = new Model.StorageArea.StorageArea(idValue, locationValue, name, type, maximumCapacityTEUs);
            storageArea.UpdateOccupancy(currentOccupancyTEUs);
            return storageArea;
        }
    }
}