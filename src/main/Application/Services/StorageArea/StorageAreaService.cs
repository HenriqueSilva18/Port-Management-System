using Application.DTO;
using Domain.Factory.StorageArea;
using Domain.IRepository.StorageArea;
using DataModel.UnitOfWork;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace Application.Services.StorageArea
{
    public class StorageAreaService : IStorageAreaService
    {
        private readonly IStorageAreaRepository _storageAreaRepository;
        private readonly IStorageAreaFactory _storageAreaFactory;
        private readonly IUnitOfWork _unitOfWork;

        public StorageAreaService(IStorageAreaRepository storageAreaRepository, IStorageAreaFactory storageAreaFactory, IUnitOfWork unitOfWork)
        {
            _storageAreaRepository = storageAreaRepository;
            _storageAreaFactory = storageAreaFactory;
            _unitOfWork = unitOfWork;
        }

        public async Task<StorageAreaDTO> CreateStorageAreaAsync(StorageAreaDTO storageAreaDTO)
        {
            var storageArea = (Domain.Model.StorageArea.StorageArea)_storageAreaFactory.NewStorageArea(storageAreaDTO.Name, storageAreaDTO.Location);
    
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
        
        public async Task<StorageAreaDTO> UpdateStorageAreaAsync(long id, StorageAreaDTO storageAreaDTO)
        {
            var existingStorageArea = _storageAreaRepository.GetById((int)id);
            if (existingStorageArea == null)
            {
                return null;
            }

            existingStorageArea.Name = storageAreaDTO.Name;
            existingStorageArea.Location = storageAreaDTO.Location;

            _storageAreaRepository.Update(existingStorageArea);
            await _unitOfWork.CompleteAsync();

            return StorageAreaDTO.ToDTO(existingStorageArea);
        }
        
    }
}