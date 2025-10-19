using Domain.Model.StorageArea;

namespace Domain.Factory.StorageArea
{
    public interface IStorageAreaFactory
    {
        Domain.Model.StorageArea.StorageArea NewStorageArea(
            string name, 
            string location, 
            StorageAreaType type, 
            int maximumCapacityTEUs);
    }
}