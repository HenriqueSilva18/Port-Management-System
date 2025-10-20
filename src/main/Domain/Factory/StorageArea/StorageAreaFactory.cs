using Domain.Model.Shared;
using Domain.Model.StorageArea;
using System;

namespace Domain.Factory.StorageArea
{
    public class StorageAreaFactory : IStorageAreaFactory
    {
        private static int _counter = 0;
        private static readonly object _lock = new object();

        /// <summary>
        /// Cria um novo StorageArea do zero (gerando novo ID automaticamente).
        /// </summary>
        public Model.StorageArea.StorageArea NewStorageArea(
            string name,
            string locationValue,
            StorageAreaType type,
            int maximumCapacityTEUs)
        {
            string idValue = GenerateStorageAreaId();
            return new Model.StorageArea.StorageArea(idValue, locationValue, name, type, maximumCapacityTEUs);
        }

        /// <summary>
        /// Cria um StorageArea reconstituído de dados existentes (por ex. do banco de dados).
        /// </summary>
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

        private string GenerateStorageAreaId()
        {
            lock (_lock)
            {
                _counter++;
                return $"STO{_counter:D7}";
            }
        }
    }
}