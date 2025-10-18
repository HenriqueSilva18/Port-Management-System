namespace Application.Services.Vessel;

using Application.DTO.Vessel;
using Domain.Model.Vessel;
using Domain.IRepository.Vessel;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

public class VesselRecordService
{
    private readonly IVesselRecordRepository _vesselRecordRepository;
    private readonly IVesselTypeRepository _vesselTypeRepository;
    
    public VesselRecordService(IVesselRecordRepository vesselRecordRepository, IVesselTypeRepository vesselTypeRepository)
    {
        _vesselRecordRepository = vesselRecordRepository;
        _vesselTypeRepository = vesselTypeRepository;
    }
    
    public async Task<IEnumerable<VesselRecordDTO>> GetAllAsync()
    {
        IEnumerable<VesselRecord> vesselRecords = await _vesselRecordRepository.GetVesselRecordsAsync();
        
        return VesselRecordDTO.ToDTO(vesselRecords);
    }
    
    public async Task<VesselRecordDTO> GetByImoAsync(string imoValue)
    {
        IMO imo;
        try
        {
            imo = new IMO(imoValue);
        }
        catch (ArgumentException)
        {
            return null; 
        }

        VesselRecord vesselRecord = await _vesselRecordRepository.GetVesselRecordByImoAsync(imo);

        if (vesselRecord != null)
        {
            return VesselRecordDTO.ToDTO(vesselRecord);
        }
        
        return null;
    }
    
    public async Task<VesselRecordDTO> Add(VesselRecordDTO dto, List<string> errorMessages)
    {
        IMO imo;
        try
        {
            imo = new IMO(dto.IMO);
        }
        catch (ArgumentException ex)
        {
            errorMessages.Add("Formato de IMO inválido: " + ex.Message);
            return null;
        }
        
        bool bExists = await _vesselRecordRepository.VesselRecordExists(imo);
        if (bExists)
        {
            errorMessages.Add("Já existe um VesselRecord com o IMO: " + dto.IMO);
            return null;
        }
        
        IVesselType vesselType = await _vesselTypeRepository.GetVesselTypeByNameAsync(dto.VesselTypeName);
        if (vesselType == null)
        {
            errorMessages.Add("O VesselType '" + dto.VesselTypeName + "' não foi encontrado.");
            return null;
        }
        
        VesselRecord vesselRecord;
        try
        {
            vesselRecord = VesselRecordDTO.ToDomain(dto, vesselType);
        }
        catch (ArgumentException ex)
        {
            errorMessages.Add("Erro de validação: " + ex.Message);
            return null;
        }
        
        VesselRecord vesselRecordSaved = await _vesselRecordRepository.Add(vesselRecord);
        
        return VesselRecordDTO.ToDTO(vesselRecordSaved);
    }
    
    public async Task<bool> Update(string imoValue, VesselRecordDTO dto, List<string> errorMessages)
    {
        if (imoValue != dto.IMO)
        {
            errorMessages.Add("Conflito no IMO. O IMO da rota não corresponde ao do objeto.");
            return false;
        }

        IMO imo;
        try
        {
            imo = new IMO(imoValue);
        }
        catch (ArgumentException ex)
        {
            errorMessages.Add("Formato de IMO inválido: " + ex.Message);
            return false;
        }
        
        VesselRecord vesselRecord = await _vesselRecordRepository.GetVesselRecordByImoAsync(imo);
        if (vesselRecord == null)
        {
            errorMessages.Add("VesselRecord com IMO " + imoValue + " não encontrado.");
            return false;
        }
        
        IVesselType vesselType = await _vesselTypeRepository.GetVesselTypeByNameAsync(dto.VesselTypeName);
        if (vesselType == null)
        {
            errorMessages.Add("O VesselType '" + dto.VesselTypeName + "' não foi encontrado.");
            return false;
        }
        
        try
        {
            VesselRecordDTO.UpdateToDomain(vesselRecord, dto, vesselType);
        }
        catch (ArgumentException ex)
        {
            errorMessages.Add("Erro de validação na atualização: " + ex.Message);
            return false;
        }
        
        await _vesselRecordRepository.Update(vesselRecord, errorMessages);
        
        return errorMessages.Count == 0;
    }
}