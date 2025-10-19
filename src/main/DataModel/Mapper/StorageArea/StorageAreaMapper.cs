using DataModel.Model;
using Domain.Model.StorageArea;
using System.Text.Json;

namespace DataModel.Mapper.StorageArea
{
    public static class StorageAreaMapper
    {
        public static IStorageArea ToDomain(StorageAreaDataModel dataModel)
        {
            var domain = new Domain.Model.StorageArea.StorageArea(
                dataModel.Name, 
                dataModel.Location,
                (StorageAreaType)dataModel.Type,
                dataModel.MaximumCapacityTEUs
            );

            typeof(Domain.Model.StorageArea.StorageArea)
                .GetProperty(nameof(IStorageArea.Id))
                ?.SetValue(domain, dataModel.Id);

            domain.UpdateOccupancy(dataModel.CurrentOccupancyTEUs);

            if (!string.IsNullOrEmpty(dataModel.ServedDockIds))
            {
                var dockIds = JsonSerializer.Deserialize<List<long>>(dataModel.ServedDockIds);
                if (dockIds != null)
                    foreach (var dockId in dockIds)
                    {
                        domain.AddServedDock(dockId);
                    }
            }

            if (!string.IsNullOrEmpty(dataModel.DockDistances))
            {
                var distances = JsonSerializer.Deserialize<Dictionary<long, double>>(dataModel.DockDistances);
                if (distances != null)
                    foreach (var kvp in distances)
                    {
                        domain.SetDockDistance(kvp.Key, kvp.Value);
                    }
            }

            return domain;
        }

        public static StorageAreaDataModel ToDataModel(IStorageArea domain)
        {
            return new StorageAreaDataModel
            {
                Id = domain.Id,
                Name = domain.Name,
                Location = domain.Location,
                Type = (int)domain.Type,
                MaximumCapacityTEUs = domain.MaximumCapacityTEUs,
                CurrentOccupancyTEUs = domain.CurrentOccupancyTEUs,
                ServedDockIds = domain.ServedDockIds.Count > 0 
                    ? JsonSerializer.Serialize(domain.ServedDockIds) 
                    : "[]",
                DockDistances = domain.DockDistances.Count > 0 
                    ? JsonSerializer.Serialize(domain.DockDistances) 
                    : "{}"
            };
        }
    }
}