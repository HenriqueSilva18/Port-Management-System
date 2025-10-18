using DataModel.Model;
using Domain.Model.StorageArea;

namespace DataModel.Mapper.StorageArea
{
    public static class StorageAreaMapper
    {
        public static IStorageArea ToDomain(StorageAreaDataModel dataModel)
        {
            var domain = new Domain.Model.StorageArea.StorageArea(dataModel.Name, dataModel.Location);
            typeof(Domain.Model.StorageArea.StorageArea).GetProperty(nameof(IStorageArea.Id)).SetValue(domain, dataModel.Id);
            return domain;
        }

        public static StorageAreaDataModel ToDataModel(IStorageArea domain)
        {
            return new StorageAreaDataModel
            {
                Id = domain.Id,
                Name = domain.Name,
                Location = domain.Location
            };
        }
    }
}