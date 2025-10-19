using Domain.Model.StorageArea;

namespace Domain.Factory.StorageArea
{
    public class StorageAreaFactory : IStorageAreaFactory
    {
        public Domain.Model.StorageArea.StorageArea NewStorageArea(
            string name, 
            string location, 
            StorageAreaType type, 
            int maximumCapacityTEUs)
        {
            return new Domain.Model.StorageArea.StorageArea(name, location, type, maximumCapacityTEUs);
        }
    }
}