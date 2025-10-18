namespace Application.Services.Vessel;

using Domain.Model.Vessel;
using Application.DTO.Vessel;
using Domain.IRepository.Vessel;
using System.Collections.Generic;
using System.Threading.Tasks;

public class VesselTypeService {
    
    private readonly IVesselTypeRepository _vesselTypeRepository;

    public VesselTypeService(IVesselTypeRepository vesselTypeRepository) {
        _vesselTypeRepository = vesselTypeRepository;
    }


    public async Task<IEnumerable<VesselTypeDTO>> GetAllAsync()
    {    
        IEnumerable<VesselType> vesselTypes = await _vesselTypeRepository.GetVesselTypesAsync();
        
        IEnumerable<VesselTypeDTO> dtos = VesselTypeDTO.ToDTO(vesselTypes);

        return dtos;
    }
    
    public async Task<VesselTypeDTO> GetByNameAsync(string name)
    {    
        VesselType vesselType =  await _vesselTypeRepository.GetVesselTypeByNameAsync(name);

        if(vesselType != null)
        {
            VesselTypeDTO dto = VesselTypeDTO.ToDTO(vesselType);
            return dto;
        }
        return null;
    }
    
    public async Task<VesselTypeDTO> Add(VesselTypeDTO vesselTypeDTO, List<string> errorMessages)
    {
        bool bExists = await _vesselTypeRepository.VesselTypeExists(vesselTypeDTO.Name);
        if(bExists) {
            errorMessages.Add("Already exists");
            return null;
        }
        
        VesselType vesselType = VesselTypeDTO.ToDomain(vesselTypeDTO);
        
        VesselType vesselTypeSaved = await _vesselTypeRepository.Add(vesselType);
        
        VesselTypeDTO dto = VesselTypeDTO.ToDTO(vesselTypeSaved);

        return dto;
    }
    
    public async Task<bool> Update(string name, VesselTypeDTO vesselTypeDTO, List<string> errorMessages)
    {
        VesselType vesselType = await _vesselTypeRepository.GetVesselTypeByNameAsync(name);

        if(vesselType != null)
        {
            VesselTypeDTO.UpdateToDomain(vesselType, vesselTypeDTO);
            
            await _vesselTypeRepository.Update(vesselType, errorMessages);

            return true;
        }
        else
        {
            errorMessages.Add("Not found");
            return false;
        }
    }
}