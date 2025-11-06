namespace Application.Services.Vessel;

using Application.DTO.Vessel;
using Domain.Factory.Vessel;
using Domain.IRepository.Vessel;
using Domain.Model.Vessel;
using DataModel.UnitOfWork;
using System.Collections.Generic;
using System.Threading.Tasks;

// Concrete implementation of the IVesselTypeService.
public class VesselTypeService : IVesselTypeService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IVesselTypeFactory _vesselTypeFactory;
    
    public VesselTypeService(IUnitOfWork unitOfWork, IVesselTypeFactory vesselTypeFactory)
    {
        _unitOfWork = unitOfWork;
        _vesselTypeFactory = vesselTypeFactory;
    }

    // Creates a new vessel type.
    public async Task<VesselTypeDTO> CreateVesselTypeAsync(VesselTypeDTO dto, List<string> errorMessages)
    {
        // 1. Check if it already exists
        bool bExists = await _unitOfWork.VesselTypeRepository.VesselTypeExistsAsync(dto.Name);
        if (bExists)
        {
            errorMessages.Add($"A VesselType with the name '{dto.Name}' already exists.");
            return null;
        }

        try
        {
            // 2. Use the Factory to create the Domain entity.
            VesselType vesselType = _vesselTypeFactory.NewVesselType(
                dto.Name,
                dto.Description,
                dto.Capacity,
                dto.MaxRows,
                dto.MaxBays,
                dto.MaxTier
            );

            // 3. Add to the repository and save.
            await _unitOfWork.VesselTypeRepository.Add(vesselType);
            await _unitOfWork.CompleteAsync();

            // 4. Convert to DTO and return.
            return VesselTypeDTO.ToDTO(vesselType);
        }
        catch (ArgumentException ex) // Catch validation errors from the entity's constructor.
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

    // Updates an existing vessel type.
    public async Task<VesselTypeDTO> UpdateVesselTypeAsync(string name, UpdateVesselTypeDTO dto, List<string> errorMessages)
    {
        // 1. Find the existing domain entity.
        VesselType vesselType = await _unitOfWork.VesselTypeRepository.GetByNameAsync(name);
        if (vesselType == null)
        {
            errorMessages.Add($"VesselType '{name}' not found.");
            return null;
        }

        try
        {
            // 2. Call the domain entity's update method.
            bool updated = vesselType.UpdateDetails(
                dto.Description,
                dto.Capacity,
                dto.MaxRows,
                dto.MaxBays,
                dto.MaxTier
            );

            if (!updated)
            {
                errorMessages.Add("Update failed. Invalid parameters provided.");
                return null;
            }

            // 3. Call the repository's update method and save.
            await _unitOfWork.VesselTypeRepository.Update(vesselType, errorMessages);
            await _unitOfWork.CompleteAsync();

            // 4. Convert the updated entity to DTO and return.
            return VesselTypeDTO.ToDTO(vesselType);
        }
        catch (Exception ex)
        {
            errorMessages.Add($"An unexpected error occurred: {ex.Message}");
            return null;
        }
    }

    // Gets all vessel types.
    public async Task<IEnumerable<VesselTypeDTO>> GetAllAsync()
    {
        var vesselTypes = await _unitOfWork.VesselTypeRepository.GetAllAsync();
        return VesselTypeDTO.ToDTO(vesselTypes);
    }

    // Gets a single vessel type by its name (PK).
    public async Task<VesselTypeDTO?> GetByNameAsync(string name)
    {
        var vesselType = await _unitOfWork.VesselTypeRepository.GetByNameAsync(name);
        if (vesselType == null)
        {
            return null;
        }
        return VesselTypeDTO.ToDTO(vesselType);
    }

    // Searches for vessel types based on filters.
    public async Task<IEnumerable<VesselTypeDTO>> SearchAsync(string? nameFilter, string? descriptionFilter)
    {
        var vesselTypes = await _unitOfWork.VesselTypeRepository.SearchAsync(nameFilter, descriptionFilter);
        return VesselTypeDTO.ToDTO(vesselTypes);
    }
}