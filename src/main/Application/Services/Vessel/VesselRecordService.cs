using DataModel.Repository.Vessel;
using DataModel.UnitOfWork;
using Domain.Factory.Vessel;
using Domain.IRepository.Vessel;

namespace Application.Services.Vessel;

using Application.DTO.Vessel;
using Domain.Model.Vessel;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

// Concrete implementation of the IVesselTypeService.
public class VesselRecordService : IVesselRecordService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IVesselRecordFactory _vesselRecordFactory;
    private readonly IVesselTypeRepository _vesselTypeRepository;
    
    public VesselRecordService(IUnitOfWork unitOfWork, IVesselRecordFactory vesselRecordFactory, IVesselTypeRepository vesselTypeRepository)
    {
        _unitOfWork = unitOfWork;
        _vesselRecordFactory = vesselRecordFactory;
        _vesselTypeRepository = vesselTypeRepository;
    }
    
    // Creates a new vessel record.
    public async Task<VesselRecordDTO> CreateVesselRecordAsync(VesselRecordDTO dto, List<string> errorMessages)
    {
        // 1. Check if the vessel record already exists
        bool exists = await _unitOfWork.VesselRecordRepository.VesselRecordExists(new IMO(dto.IMO));
        if (exists)
        {
            errorMessages.Add($"A VesselRecord with the IMO '{dto.IMO}' already exists.");
            return null;
        }
        
        try
        {
            // 2. Fetch the associated VesselType
            IVesselType vesselType = await _vesselTypeRepository.GetByNameAsync(dto.VesselTypeName);
            if (vesselType == null)
            {
                errorMessages.Add($"VesselType '{dto.VesselTypeName}' was not found.");
                return null;
            }

            // 3. Use the DTO or Factory to create the Domain entity
            VesselRecord vesselRecord = _vesselRecordFactory.NewVesselRecord(
                dto.IMO,
                dto.Name,
                dto.Owner,
                vesselType
            );
            
            // 4. Add to the repository and save
            await _unitOfWork.VesselRecordRepository.Add(vesselRecord);
            await _unitOfWork.CompleteAsync();

            // 5. Convert to DTO and return
            return VesselRecordDTO.ToDTO(vesselRecord);
        }
        catch (ArgumentException ex) // Catch validation errors from domain constructor
        {
            errorMessages.Add(ex.Message);
            return null;
        }
        catch (Exception ex)
        {
            errorMessages.Add($"An unexpected error occurred: {ex.Message}");
            return null;
        }
    }

    // Updates an existing vessel record.
    public async Task<VesselRecordDTO> UpdateVesselRecordAsync(string imoValue, VesselRecordDTO dto, List<string> errorMessages)
    {
        // 1. Find the existing VesselRecord by IMO
        VesselRecord vesselRecord = await _unitOfWork.VesselRecordRepository.GetVesselRecordByImoAsync(new IMO(imoValue));
        if (vesselRecord == null)
        {
            errorMessages.Add($"VesselRecord with IMO '{imoValue}' not found.");
            return null;
        }

        try
        {
            // 2. Fetch the associated VesselType (if updating type name)
            IVesselType vesselType = await _unitOfWork.VesselTypeRepository.GetByNameAsync(dto.VesselTypeName);
            if (vesselType == null)
            {
                errorMessages.Add($"VesselType '{dto.VesselTypeName}' not found.");
                return null;
            }

            // 3. Call the domain entity's update method
            bool updated = vesselRecord.UpdateDetails(
                dto.Name,
                dto.Owner,
                vesselType
            );

            if (!updated)
            {
                errorMessages.Add("Update failed. Invalid parameters provided.");
                return null;
            }

            // 4. Persist changes through repository + UnitOfWork
            await _unitOfWork.VesselRecordRepository.Update(vesselRecord, errorMessages);
            await _unitOfWork.CompleteAsync();

            // 5. Return success
            return VesselRecordDTO.ToDTO(vesselRecord);
        }
        catch (Exception ex)
        {
            errorMessages.Add($"An unexpected error occurred: {ex.Message}");
            return null;
        }
    }

    
    // Gets all vessel records.
    public async Task<IEnumerable<VesselRecordDTO>> GetAllAsync()
    {
        IEnumerable<VesselRecord> vesselRecords = await _unitOfWork.VesselRecordRepository.GetVesselRecordsAsync();
        
        return VesselRecordDTO.ToDTO(vesselRecords);
    }

    // Gets a single vessel record by its IMO number.
    public async Task<VesselRecordDTO> GetByImoAsync(string imoValue) {
        IMO imo;
        try {
            imo = new IMO(imoValue);
        }
        catch (ArgumentException) {
            return null;
        }

        VesselRecord vesselRecord = await _unitOfWork.VesselRecordRepository.GetVesselRecordByImoAsync(imo);

        if (vesselRecord != null) {
            return VesselRecordDTO.ToDTO(vesselRecord);
        }

        return null;
    }

    // Searches for vessel records based on imo.
    public async Task<IEnumerable<VesselRecordDTO>> SearchVesselRecordsByIMO(string? imo)
    {
        var vesselRecords = await _unitOfWork.VesselRecordRepository.SearchVesselRecordsByIMO(imo);
        return VesselRecordDTO.ToDTO(vesselRecords);
    }
    
    // Searches for vessel records based on name.
    public async Task<IEnumerable<VesselRecordDTO>> SearchVesselRecordsByName(string? name)
    {
        var vesselRecords = await _unitOfWork.VesselRecordRepository.SearchVesselRecordsByName(name);
        return VesselRecordDTO.ToDTO(vesselRecords);
    }
    
    // Searches for vessel records based on operator.
    public async Task<IEnumerable<VesselRecordDTO>> SearchVesselRecordsByOperator(string? op)
    {
        var vesselRecords = await _unitOfWork.VesselRecordRepository.SearchVesselRecordsByOperator(op);
        return VesselRecordDTO.ToDTO(vesselRecords);
    }
}