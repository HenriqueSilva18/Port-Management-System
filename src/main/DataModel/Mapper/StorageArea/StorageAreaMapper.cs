using Domain.Factory.StorageArea;
using Domain.Model.StorageArea;
using Domain.Model.Shared;
using System.Collections.Generic;
using System.Linq;
using System;
using System.Text.Json;
using DataModel.Model;

namespace DataModel.Mapper.StorageArea
{
    public class StorageAreaMapper
    {
        private readonly IStorageAreaFactory _storageAreaFactory;

        public StorageAreaMapper(IStorageAreaFactory storageAreaFactory)
        {
            _storageAreaFactory = storageAreaFactory;
        }

        // Converte DataModel (persistência) -> Domínio
        public Domain.Model.StorageArea.StorageArea ToDomain(StorageAreaDataModel dataModel)
        {
            if (dataModel == null)
                return null;

            // Usa RehydrateStorageArea no lugar de NewStorageArea
            var domain = _storageAreaFactory.RehydrateStorageArea(
                dataModel.Id,
                dataModel.Location,
                dataModel.Name,
                (StorageAreaType)dataModel.Type,
                dataModel.MaximumCapacityTEUs,
                dataModel.CurrentOccupancyTEUs
            );

            // Docks servidos (JSON -> Domain)
            if (!string.IsNullOrEmpty(dataModel.ServedDockIds))
            {
                var dockIds = JsonSerializer.Deserialize<List<string>>(dataModel.ServedDockIds);
                if (dockIds != null)
                {
                    foreach (var dockId in dockIds)
                    {
                        domain.AddServedDock(new Identifier(dockId));
                    }
                }
            }

            // Distâncias dos docks (JSON -> Domain)
            if (!string.IsNullOrEmpty(dataModel.DockDistances))
            {
                var distances = JsonSerializer.Deserialize<Dictionary<string, double>>(dataModel.DockDistances);
                if (distances != null)
                {
                    foreach (var kvp in distances)
                    {
                        domain.SetDockDistance(new Identifier(kvp.Key), kvp.Value);
                    }
                }
            }

            return domain;
        }

        // Converte lista de DataModels -> lista de Domínios
        public IEnumerable<Domain.Model.StorageArea.StorageArea> ToDomain(IEnumerable<StorageAreaDataModel> dataModels)
        {
            return dataModels?.Select(dm => ToDomain(dm)).ToList();
        }

        // Converte Domínio -> DataModel (persistência)
        public StorageAreaDataModel ToDataModel(Domain.Model.StorageArea.StorageArea domain)
        {
            if (domain == null)
                return null;

            return new StorageAreaDataModel
            {
                Id = domain.Id.ToString(),
                Name = domain.Name,
                Location = domain.Location.Value,
                Type = (int)domain.Type,
                MaximumCapacityTEUs = domain.MaximumCapacityTEUs,
                CurrentOccupancyTEUs = domain.CurrentOccupancyTEUs,
                ServedDockIds = domain.ServedDockIds.Any()
                    ? JsonSerializer.Serialize(domain.ServedDockIds.Select(id => id.ToString()))
                    : "[]",
                DockDistances = domain.DockDistances.Any()
                    ? JsonSerializer.Serialize(
                        domain.DockDistances.ToDictionary(
                            kvp => kvp.Key.ToString(),
                            kvp => kvp.Value))
                    : "{}"
            };
        }

        // Atualiza um DataModel com dados de um domínio existente
        public bool UpdateDataModel(StorageAreaDataModel dataModel, Domain.Model.StorageArea.StorageArea domain)
        {
            if (dataModel == null || domain == null)
                return false;

            dataModel.Name = domain.Name;
            dataModel.Location = domain.Location.Value;
            dataModel.Type = (int)domain.Type;
            dataModel.MaximumCapacityTEUs = domain.MaximumCapacityTEUs;
            dataModel.CurrentOccupancyTEUs = domain.CurrentOccupancyTEUs;
            dataModel.ServedDockIds = domain.ServedDockIds.Any()
                ? JsonSerializer.Serialize(domain.ServedDockIds.Select(id => id.ToString()))
                : "[]";
            dataModel.DockDistances = domain.DockDistances.Any()
                ? JsonSerializer.Serialize(
                    domain.DockDistances.ToDictionary(
                        kvp => kvp.Key.ToString(),
                        kvp => kvp.Value))
                : "{}";

            return true;
        }
    }
}