namespace Application.Services.ShippingAgent;

using Application.DTO.ShippingAgent;
using Domain.Model.ShippingAgent;
using Domain.Model.Shared; 
using Domain.IRepository.ShippingAgent;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;


public class OrganizationService
{
    private readonly IOrganizationRepository _organizationRepository;
    private readonly IRepresentativeRepository _representativeRepository; 

    public OrganizationService(IOrganizationRepository organizationRepository, IRepresentativeRepository representativeRepository)
    {
        _organizationRepository = organizationRepository;
        _representativeRepository = representativeRepository;
    }

   
    public virtual async Task<IEnumerable<OrganizationDTO>> GetAllAsync()
    {
        var organizations = await _organizationRepository.GetOrganizationsAsync();
        return OrganizationDTO.ToDTO(organizations);
    }

   
    public virtual async Task<OrganizationDTO> GetByIdAsync(string idValue)
    {
        Identifier id;
        try
        {
            id = new Identifier(idValue);
        }
        catch (ArgumentException)
        {
            return null; 
        }

        var organization = await _organizationRepository.GetOrganizationByIdAsync(id);

        return organization != null ? OrganizationDTO.ToDTO(organization) : null;
    }

   
    public virtual async Task<OrganizationDTO> Add(OrganizationDTO dto, List<string> errorMessages)
    {
        Identifier id;
        try
        {
           
            id = new Identifier(dto.Id);
        }
        catch (ArgumentException ex)
        {
            errorMessages.Add("Formato de ID da Organização inválido: " + ex.Message);
            return null;
        }

        
        bool orgExists = await _organizationRepository.OrganizationExists(id);
        if (orgExists)
        {
            errorMessages.Add($"Organização com ID '{dto.Id}' já existe.");
            return null;
        }

       
        if (dto.Representatives == null || !dto.Representatives.Any())
        {
            
            errorMessages.Add("A Organização deve ter pelo menos um representante no registo inicial.");
            return null;
        }

        var representativeEntities = new List<Representative>();
        foreach (var repDto in dto.Representatives)
        {
            CitizenId citizenId;
            try
            {
                citizenId = new CitizenId(repDto.CitizenId);
            }
            catch (ArgumentException ex)
            {
                errorMessages.Add($"Formato de Citizen ID inválido para representante '{repDto.Name}': {ex.Message}");
                return null;
            }

           
            bool repExists = await _representativeRepository.RepresentativeExists(citizenId);
            if (repExists)
            {
                
                errorMessages.Add($"Representante com Citizen ID '{repDto.CitizenId}' ('{repDto.Name}') já existe no sistema.");
                return null;
            }

           
            try
            {
                var representative = RepresentativeDTO.ToDomain(repDto);
                representativeEntities.Add(representative);
            }
            catch (ArgumentException ex)
            {
                 errorMessages.Add($"Erro ao validar dados do representante '{repDto.Name}' (Citizen ID: {repDto.CitizenId}): {ex.Message}");
                 return null;
            }
        }
        
        if (representativeEntities.GroupBy(r => r.CitizenId).Any(g => g.Count() > 1))
        {
            errorMessages.Add("O pedido contém representantes duplicados (mesmo Citizen ID).");
            return null;
        }


       
        Organization organization;
        try
        {
           
            organization = OrganizationDTO.ToDomain(dto, representativeEntities);
        }
        catch (ArgumentException ex) 
        {
            errorMessages.Add("Erro de validação ao criar Organização: " + ex.Message);
            return null;
        }

       
        var savedOrganization = await _organizationRepository.Add(organization);

       
        return OrganizationDTO.ToDTO(savedOrganization);
    }

    
    public virtual async Task<bool> Update(string idValue, OrganizationDTO dto, List<string> errorMessages)
    {
        
        if (idValue != dto.Id)
        {
            errorMessages.Add("Conflito no ID da Organização. O ID da rota não corresponde ao do objeto.");
            return false;
        }

        Identifier id;
        try
        {
            
            id = new Identifier(idValue);
        }
        catch (ArgumentException ex)
        {
            errorMessages.Add("Formato de ID da Organização inválido: " + ex.Message);
            return false;
        }

        
        var organization = await _organizationRepository.GetOrganizationByIdAsync(id);
        if (organization == null)
        {
            errorMessages.Add($"Organização com ID '{idValue}' não encontrada.");
            return false;
        }

        try
        {
            
            var newAddress = new Address(dto.Street, dto.City, dto.PostalCode, dto.Country);
        
            if (!organization.UpdateNames(dto.LegalName, dto.AlternativeName))
            {
                
                errorMessages.Add("Erro de validação ao atualizar dados da Organização: Nomes inválidos.");
                return false;
            }
            
           
            if (!organization.UpdateAddress(newAddress))
            {
                 errorMessages.Add("Erro de validação ao atualizar dados da Organização: Endereço inválido.");
                 return false;
            }
            
            
        }
        catch (ArgumentException ex) 
        {
             errorMessages.Add("Erro de validação ao atualizar dados da Organização: " + ex.Message);
             return false;
        }


       
        bool syncOk = await SynchronizeRepresentatives(organization, dto.Representatives, errorMessages);
        if (!syncOk)
        {
            return false; 
        }

       
        await _organizationRepository.Update(organization, errorMessages);

        return errorMessages.Count == 0;
    }

    private async Task<bool> SynchronizeRepresentatives(Organization organization, ICollection<RepresentativeDTO> desiredRepDTOs, List<string> errorMessages)
    {
        if (desiredRepDTOs == null)
        {
             errorMessages.Add("A lista de representantes não pode ser nula durante a atualização.");
             return false;
        }

        var currentReps = organization.GetRepresentatives().ToList(); // Obter lista atual
        var desiredCitizenIds = desiredRepDTOs.Select(d => d.CitizenId).ToHashSet();
        var currentCitizenIds = currentReps.Select(r => r.CitizenId.Value).ToHashSet();

       
        var repsToRemove = currentReps
                           .Where(r => !desiredCitizenIds.Contains(r.CitizenId.Value))
                           .ToList();

        foreach (var repToRemove in repsToRemove)
        {
            
            if (!organization.RemoveRepresentative(repToRemove.CitizenId))
            {
                 errorMessages.Add($"Não foi possível remover o representante com Citizen ID '{repToRemove.CitizenId.Value}'. A organização deve ter pelo menos um.");
                 return false;
            }
           
        }

        var dtosToAdd = desiredRepDTOs
                        .Where(d => !currentCitizenIds.Contains(d.CitizenId))
                        .ToList();

        foreach (var dtoToAdd in dtosToAdd)
        {
            CitizenId citizenId;
            try { citizenId = new CitizenId(dtoToAdd.CitizenId); }
            catch (ArgumentException ex) {
                 errorMessages.Add($"Formato inválido de Citizen ID '{dtoToAdd.CitizenId}' para novo representante '{dtoToAdd.Name}': {ex.Message}");
                 return false;
            }

           
            var existingRep = await _representativeRepository.GetRepresentativeByIdAsync(citizenId);

            Representative repToAdd;
            if (existingRep != null)
            {
                
                 errorMessages.Add($"Tentativa de adicionar representante existente com Citizen ID '{dtoToAdd.CitizenId}' à organização.");
                 return false;
            }
            else
            {
                
                 try {
                     repToAdd = RepresentativeDTO.ToDomain(dtoToAdd);
                    
                 } catch (ArgumentException ex) {
                     errorMessages.Add($"Erro ao validar dados do novo representante '{dtoToAdd.Name}' (Citizen ID: {dtoToAdd.CitizenId}): {ex.Message}");
                     return false;
                 }
            }

            
            if (!organization.AddRepresentative(repToAdd))
            {
               
                errorMessages.Add($"Falha ao adicionar representante '{repToAdd.Name}' (Citizen ID: {repToAdd.CitizenId}) à organização (possível duplicado interno?).");
                return false;
            }
        }

        return true; 
    }
}