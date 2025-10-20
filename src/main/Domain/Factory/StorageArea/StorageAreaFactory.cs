using Domain.Model.Shared;
using Domain.Model.StorageArea;
using System;
using System.Linq;

namespace Domain.Factory.StorageArea
{
    public class StorageAreaFactory : IStorageAreaFactory
    {
        private static int _counter = 0;
        private static readonly object _lock = new object();

        /// <summary>
        /// Define manualmente o valor do contador (usado ao reiniciar a aplicação).
        /// </summary>
        public static void SetCounter(int value)
        {
            lock (_lock)
            {
                _counter = value;
            }
        }

        /// <summary>
        /// Cria um novo StorageArea do zero (gerando novo ID automaticamente).
        /// </summary>
        public Model.StorageArea.StorageArea NewStorageArea(
            string name,
            string locationValue,
            string arg_type,
            int maximumCapacityTEUs)
        {
            if (!Enum.TryParse<StorageAreaType>(arg_type, true, out var type))
                throw new ArgumentException($"Invalid storage area type: {arg_type}");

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

        /// <summary>
        /// Gera um novo ID incremental (STO0000001, STO0000002, ...).
        /// </summary>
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
