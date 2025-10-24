using Application.DTO.StorageArea;
using Application.Utils;
using Domain.Factory.StorageArea;
using Domain.IRepository.StorageArea;
using Domain.Model.StorageArea;
using Domain.Model.Shared;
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
            

            var lastId = await _storageAreaRepository.GetLastStorageAreaIdAsync();
            string newIdValue = IdentifierUtils.GenerateNextId("STO", lastId?.Value, "STO0000001");
            var id = new Identifier(newIdValue);

            var storageArea = _storageAreaFactory.NewStorageArea(
                id,
                dto.Name,
                dto.Location,
                dto.Type,
                dto.MaximumCapacityTEUs);


            if (dto.CurrentOccupancyTEUs > 0)
            {
                if (!storageArea.UpdateOccupancy(dto.CurrentOccupancyTEUs))
                    throw new ArgumentException("Occupancy cannot exceed maximum capacity.");
            }

            
            // Converter cada dockId para Identifier
            if (dto.ServedDockIds != null)
            {
                foreach (var dockId in dto.ServedDockIds)
                    storageArea.AddServedDock(new Identifier(dockId));
            }

            if (dto.DockDistances != null && dto.DockDistances.Count > 0)
            {
                if (dto.ServedDockIds == null || dto.ServedDockIds.Count == 0)
                    throw new InvalidOperationException(
                        "Cannot set dock distances when storage area serves all docks. Please specify served docks first.");

                foreach (var kvp in dto.DockDistances)
                {
                    if (dto.ServedDockIds != null && !dto.ServedDockIds.Contains(kvp.Key))
                        throw new InvalidOperationException(
                            $"Cannot set distance for dock {kvp.Key}. This dock is not in the served docks list.");

                    storageArea.SetDockDistance(new Identifier(kvp.Key), kvp.Value);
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

        

        public async Task<StorageAreaDTO?> GetStorageAreaByIdAsync(string id)
        {
            var storageArea = _storageAreaRepository.GetById(id);
            if (storageArea == null)
                return null;

            return StorageAreaDTO.ToDTO(storageArea);
        }

        public async Task<StorageAreaDTO?> UpdateStorageAreaAsync(string id, StorageAreaDTO dto)
        {
            var existingStorageArea = _storageAreaRepository.GetById(id);
            if (existingStorageArea == null)
                return null;

            existingStorageArea.Name = dto.Name;
            existingStorageArea.UpdateLocation(dto.Location);

            if (!string.IsNullOrEmpty(dto.Type)
                && Enum.TryParse(dto.Type, true, out StorageAreaType type))
            {
                existingStorageArea.UpdateType(type);
            }

            if (dto.MaximumCapacityTEUs > 0)
                existingStorageArea.UpdateCapacity(dto.MaximumCapacityTEUs);

            if (dto.ServedDockIds != null)
            {
                foreach (var dockId in existingStorageArea.ServedDockIds.ToList())
                    existingStorageArea.RemoveServedDock(dockId);

                foreach (var dockId in dto.ServedDockIds)
                    existingStorageArea.AddServedDock(new Identifier(dockId));
            }

            if (dto.DockDistances != null && dto.DockDistances.Count > 0)
            {
                if ((dto.ServedDockIds == null || dto.ServedDockIds.Count == 0)
                    && !existingStorageArea.ServesAllDocks())
                {
                    throw new InvalidOperationException(
                        "Cannot set dock distances when storage area serves all docks.");
                }

                foreach (var kvp in dto.DockDistances)
                {
                    if (!existingStorageArea.ServesDock(new Identifier(kvp.Key)))
                        throw new InvalidOperationException(
                            $"Cannot set distance for dock {kvp.Key}. This dock is not in the served docks list.");

                    existingStorageArea.SetDockDistance(new Identifier(kvp.Key), kvp.Value);
                }
            }

            _storageAreaRepository.Update(existingStorageArea);
            await _unitOfWork.CompleteAsync();

            return StorageAreaDTO.ToDTO(existingStorageArea);
        }

        public async Task<bool> DeleteStorageAreaAsync(string id)
        {
            var storageArea = _storageAreaRepository.GetById(id);
            if (storageArea == null)
                return false;

            _storageAreaRepository.Remove(storageArea);
            await _unitOfWork.CompleteAsync();
            return true;
        }

        public async Task<StorageAreaDTO?> UpdateOccupancyAsync(string id, int newOccupancy)
        {
            var storageArea = _storageAreaRepository.GetById(id);
            if (storageArea == null)
                return null;

            storageArea.UpdateOccupancy(newOccupancy);
            _storageAreaRepository.Update(storageArea);
            await _unitOfWork.CompleteAsync();

            return StorageAreaDTO.ToDTO(storageArea);
        }
        

        public async Task<StorageAreaDTO?> AddServedDockAsync(string storageAreaId, string dockId)
        {
            var storageArea = _storageAreaRepository.GetById(storageAreaId);
            if (storageArea == null)
                return null;

            storageArea.AddServedDock(new Identifier(dockId));
            _storageAreaRepository.Update(storageArea);
            await _unitOfWork.CompleteAsync();

            return StorageAreaDTO.ToDTO(storageArea);
        }

        public async Task<StorageAreaDTO?> RemoveServedDockAsync(string storageAreaId, string dockId)
        {
            var storageArea = _storageAreaRepository.GetById(storageAreaId);
            if (storageArea == null)
                return null;

            storageArea.RemoveServedDock(new Identifier(dockId));
            _storageAreaRepository.Update(storageArea);
            await _unitOfWork.CompleteAsync();

            return StorageAreaDTO.ToDTO(storageArea);
        }

        public async Task<StorageAreaDTO?> SetDockDistanceAsync(string storageAreaId, string dockId, double distance)
        {
            var storageArea = _storageAreaRepository.GetById(storageAreaId);
            if (storageArea == null)
                return null;

            storageArea.SetDockDistance(new Identifier(dockId), distance);
            _storageAreaRepository.Update(storageArea);
            await _unitOfWork.CompleteAsync();

            return StorageAreaDTO.ToDTO(storageArea);
        }
    }
}