namespace Application.Services.Dock;

using Application.DTO.Dock;
using Domain.Model.Dock;
using Domain.Model.Shared;
using Domain.Model.Vessel;
using Domain.IRepository.Dock;
using Domain.IRepository.Vessel;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

public class DockService
{
    private readonly IDockRepository _dockRepository;
    private readonly IVesselTypeRepository _vesselTypeRepository;
    
    public DockService(IDockRepository dockRepository, IVesselTypeRepository vesselTypeRepository)
    {
        _dockRepository = dockRepository;
        _vesselTypeRepository = vesselTypeRepository;
    }
    
    // Obtém todas as Docas (Docks).
    public async Task<IEnumerable<DockDTO>> GetAllAsync()
    {
        IEnumerable<Dock> docks = await _dockRepository.GetDocksAsync();
        
        return DockDTO.ToDTO(docks);
    }
    
    // Obtém uma Doca específica pelo seu ‘id’.
    public async Task<DockDTO> GetByIdAsync(string idValue)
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

        Dock dock = await _dockRepository.GetDockByIdAsync(id);

        if (dock != null)
        {
            return DockDTO.ToDTO(dock);
        }
        
        return null;
    }
    
    // Adiciona uma nova Doca.
    public async Task<DockDTO> Add(DockDTO dto, List<string> errorMessages)
    {
        Identifier id;
        try
        {
            // Validar o formato do ‘id’
            id = new Identifier(dto.Id);
        }
        catch (ArgumentException ex)
        {
            errorMessages.Add("Formato de ID inválido: " + ex.Message);
            return null;
        }

        // Verificar se a Doca já existe
        bool bExists = await _dockRepository.DockExists(id);
        if (bExists)
        {
            errorMessages.Add("Já existe uma Doca com o ID: " + dto.Id);
            return null;
        }

        // Obter a coleção de entidades VesselType
        ICollection<IVesselType> vesselTypes;
        try
        {
            vesselTypes = await GetVesselTypesFromNames(dto.AvailableVesselTypeNames, errorMessages);
            if (vesselTypes == null)
            {
                return null;
            }
        }
        catch (ArgumentException ex)
        {
             errorMessages.Add(ex.Message);
             return null;
        }


        // Converter DTO para Domínio
        Dock dock;
        try
        {
            // Invocar o construtor da Doca, que valida os parametros
            dock = DockDTO.ToDomain(dto, vesselTypes);
        }
        catch (ArgumentException ex) // Apanha validações do construtor
        {
            errorMessages.Add("Erro de validação: " + ex.Message);
            return null;
        }

        // Adicionar ao repositório
        Dock dockSaved = await _dockRepository.Add(dock);

        // Retornar o DTO do objeto guardado
        return DockDTO.ToDTO(dockSaved);
    }
    
    // Atualiza uma Doca existente.
    public async Task<bool> Update(string idValue, DockDTO dto, List<string> errorMessages)
    {
        // Garantir que o ID da rota é o mesmo do DTO
        if (idValue != dto.Id)
        {
            errorMessages.Add("Conflito no ID. O ID da rota não corresponde ao do objeto.");
            return false;
        }

        Identifier id;
        try
        {
            // Validar o formato do ‘id’
            id = new Identifier(idValue);
        }
        catch (ArgumentException ex)
        {
            errorMessages.Add("Formato de ID inválido: " + ex.Message);
            return false;
        }
        
        // Obter a entidade Dock existente
        Dock dock = await _dockRepository.GetDockByIdAsync(id);
        if (dock == null)
        {
            errorMessages.Add("Doca com ID " + idValue + " não encontrada.");
            return false;
        }

        // Atualizar as propriedades simples
        try
        {
            DockDTO.UpdateToDomain(dock, dto);
        }
        catch (ArgumentException ex)
        {
            errorMessages.Add("Erro de validação na atualização: " + ex.Message);
            return false;
        }
        
        // Sincronizar a coleção de VesselTypes
        bool syncOk = await SynchronizeVesselTypes(dock, dto.AvailableVesselTypeNames, errorMessages);
        if (!syncOk)
        {
            return false;
        }
        
        // Guardar as alterações no repositório
        await _dockRepository.Update(dock, errorMessages);

        // Retorna true se não houve erros
        return errorMessages.Count == 0;
    }
    
    
    // Helper para obter uma lista de objetos IVesselType
    private async Task<ICollection<IVesselType>> GetVesselTypesFromNames(ICollection<string> typeNames, List<string> errorMessages)
    {
        // Validação da regra de negócio "um ou mais"
        if (typeNames == null || !typeNames.Any())
        {
            throw new ArgumentException("A Doca deve ter pelo menos um Tipo de Navio (VesselType) disponível.");
        }

        ICollection<IVesselType> vesselTypes = new List<IVesselType>();
        
        foreach (string typeName in typeNames.Distinct()) // Usa Distinct para evitar processamento duplicado
        {
            IVesselType vt = await _vesselTypeRepository.GetVesselTypeByNameAsync(typeName);
            if (vt == null)
            {
                // Se *qualquer* tipo não for encontrado, a operação falha.
                errorMessages.Add($"O Tipo de Navio (VesselType) '{typeName}' não foi encontrado.");
                return null; 
            }
            vesselTypes.Add(vt);
        }
        
        return vesselTypes;
    }
    
    // Helper para sincronizar a coleção de VesselTypes da entidade Dock
    private async Task<bool> SynchronizeVesselTypes(Dock dock, ICollection<string> desiredTypeNames, List<string> errorMessages)
    {
        // Obter estado atual e desejado
        var currentTypeNames = dock.GetAvailableVesselTypes()
                                   .Select(vt => vt.GetName())
                                   .ToHashSet();
        
        var desiredTypesSet = desiredTypeNames.ToHashSet();

        // Identificar quais remover
        var namesToRemove = currentTypeNames.Where(n => !desiredTypesSet.Contains(n)).ToList();
        foreach (string nameToRemove in namesToRemove)
        {
            IVesselType typeToRemove = dock.GetAvailableVesselTypes().First(vt => vt.GetName() == nameToRemove);
            
            // Tenta remover. A entidade 'Dock' irá bloquear se for o último item.
            if (!dock.RemoveVesselType(typeToRemove))
            {
                errorMessages.Add($"Não foi possível remover o tipo '{nameToRemove}'. A Doca deve ter pelo menos um tipo de navio disponível.");
                return false;
            }
        }

        // Identificar quais adicionar
        var namesToAdd = desiredTypesSet.Where(n => !currentTypeNames.Contains(n)).ToList();
        foreach (string nameToAdd in namesToAdd)
        {
            // Obter a entidade IVesselType do repositório
            IVesselType typeToAdd = await _vesselTypeRepository.GetVesselTypeByNameAsync(nameToAdd);
            if (typeToAdd == null)
            {
                errorMessages.Add($"Tipo de Navio '{nameToAdd}' para adicionar não foi encontrado.");
                return false;
            }
            
            // Adiciona (a entidade 'Dock' irá lidar com duplicados se necessário)
            dock.AddVesselType(typeToAdd);
        }

        return true;
    }
}