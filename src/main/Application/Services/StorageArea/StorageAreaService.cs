using Application.DTO.StorageArea;
using Domain.Factory.StorageArea;
using Domain.IRepository.StorageArea;
using Domain.Model.StorageArea;
using DataModel.UnitOfWork;

namespace Application.Services.StorageArea
{

    public class StorageAreaService : IStorageAreaService
    {
        private readonly IStorageAreaRepository _storageAreaRepository;
        private readonly IStorageAreaFactory _storageAreaFactory;
        private readonly IUnitOfWork _unitOfWork;

        public StorageAreaService(
            IStorageAreaRepository storageAreaRepository, 
            IStorageAreaFactory storageAreaFactory, 
            IUnitOfWork unitOfWork)
        {
            _storageAreaRepository = storageAreaRepository;
            _storageAreaFactory = storageAreaFactory;
            _unitOfWork = unitOfWork;
        }

        public async Task<StorageAreaDTO> CreateStorageAreaAsync(StorageAreaDTO dto)
        {
            if (!Enum.TryParse<StorageAreaType>(dto.Type, true, out var type))
            {
                throw new ArgumentException($"Invalid storage area type: {dto.Type}");
            }

            var storageArea = _storageAreaFactory.NewStorageArea(
                dto.Name, 
                dto.Location, 
                type, 
                dto.MaximumCapacityTEUs);

            if (dto.ServedDockIds != null)
            {
                foreach (var dockId in dto.ServedDockIds)
                {
                    storageArea.AddServedDock(dockId);
                }
            }

            if (dto.DockDistances != null && dto.DockDistances.Count > 0)
            {
                if (dto.ServedDockIds == null || dto.ServedDockIds.Count == 0)
                {
                    throw new InvalidOperationException(
                        "Cannot set dock distances when storage area serves all docks. Please specify served docks first.");
                }

                foreach (var kvp in dto.DockDistances)
                {
                    if (dto.ServedDockIds != null && !dto.ServedDockIds.Contains(kvp.Key))
                    {
                        throw new InvalidOperationException(
                            $"Cannot set distance for dock {kvp.Key}. This dock is not in the served docks list.");
                    }
                    storageArea.SetDockDistance(kvp.Key, kvp.Value);
                }
            }

            _storageAreaRepository.Add(storageArea);
            await _unitOfWork.CompleteAsync();

            return StorageAreaDTO.ToDTO(storageArea);
        }

        public async Task<IEnumerable<StorageAreaDTO>> GetAllStorageAreasAsync()
        {
            var storageAreas = _storageAreaRepository.GetAll();
            return StorageAreaDTO.ToDTO(storageAreas);
        }

        public async Task<StorageAreaDTO> GetStorageAreaByIdAsync(long id)
        {
            var storageArea = _storageAreaRepository.GetById((int)id);
            if (storageArea == null)
            {
                return null;
            }
            return StorageAreaDTO.ToDTO(storageArea);
        }

        public async Task<StorageAreaDTO> UpdateStorageAreaAsync(long id, StorageAreaDTO dto)
        {
            var existingStorageArea = _storageAreaRepository.GetById((int)id);
            if (existingStorageArea == null)
            {
                return null;
            }

            existingStorageArea.Name = dto.Name;
            existingStorageArea.Location = dto.Location;

            if (!string.IsNullOrEmpty(dto.Type))
            {
                if (Enum.TryParse<StorageAreaType>(dto.Type, true, out var type))
                {
                    existingStorageArea.Type = type;
                }
            }

            if (dto.MaximumCapacityTEUs > 0)
            {
                existingStorageArea.UpdateCapacity(dto.MaximumCapacityTEUs);
            }

            if (dto.ServedDockIds != null)
            {
                foreach (var dockId in existingStorageArea.ServedDockIds.ToList())
                {
                    existingStorageArea.RemoveServedDock(dockId);
                }

                foreach (var dockId in dto.ServedDockIds)
                {
                    existingStorageArea.AddServedDock(dockId);
                }
            }

            if (dto.DockDistances != null && dto.DockDistances.Count > 0)
            {
                if ((dto.ServedDockIds == null || dto.ServedDockIds.Count == 0) && !existingStorageArea.ServesAllDocks())
                {
                    throw new InvalidOperationException(
                        "Cannot set dock distances when storage area serves all docks.");
                }

                foreach (var kvp in dto.DockDistances)
                {
                    if (!existingStorageArea.ServesDock(kvp.Key))
                    {
                        throw new InvalidOperationException(
                            $"Cannot set distance for dock {kvp.Key}. This dock is not in the served docks list.");
                    }
                    existingStorageArea.SetDockDistance(kvp.Key, kvp.Value);
                }
            }

            _storageAreaRepository.Update(existingStorageArea);
            await _unitOfWork.CompleteAsync();

            return StorageAreaDTO.ToDTO(existingStorageArea);
        }

        public async Task<bool> DeleteStorageAreaAsync(long id)
        {
            var storageArea = _storageAreaRepository.GetById((int)id);
            if (storageArea == null)
            {
                return false;
            }

            _storageAreaRepository.Remove(storageArea);
            await _unitOfWork.CompleteAsync();
            return true;
        }

        public async Task<StorageAreaDTO> UpdateOccupancyAsync(long id, int newOccupancy)
        {
            var storageArea = _storageAreaRepository.GetById((int)id);
            if (storageArea == null)
            {
                return null;
            }

            storageArea.UpdateOccupancy(newOccupancy);
            _storageAreaRepository.Update(storageArea);
            await _unitOfWork.CompleteAsync();

            return StorageAreaDTO.ToDTO(storageArea);
        }

        public async Task<StorageAreaDTO> AddServedDockAsync(long storageAreaId, long dockId)
        {
            var storageArea = _storageAreaRepository.GetById((int)storageAreaId);
            if (storageArea == null)
            {
                return null;
            }

            storageArea.AddServedDock(dockId);
            _storageAreaRepository.Update(storageArea);
            await _unitOfWork.CompleteAsync();

            return StorageAreaDTO.ToDTO(storageArea);
        }

        public async Task<StorageAreaDTO> RemoveServedDockAsync(long storageAreaId, long dockId)
        {
            var storageArea = _storageAreaRepository.GetById((int)storageAreaId);
            if (storageArea == null)
            {
                return null;
            }

            storageArea.RemoveServedDock(dockId);
            _storageAreaRepository.Update(storageArea);
            await _unitOfWork.CompleteAsync();

            return StorageAreaDTO.ToDTO(storageArea);
        }

        public async Task<StorageAreaDTO> SetDockDistanceAsync(long storageAreaId, long dockId, double distance)
        {
            var storageArea = _storageAreaRepository.GetById((int)storageAreaId);
            if (storageArea == null)
            {
                return null;
            }

            storageArea.SetDockDistance(dockId, distance);
            _storageAreaRepository.Update(storageArea);
            await _unitOfWork.CompleteAsync();

            return StorageAreaDTO.ToDTO(storageArea);
        }
    }
}