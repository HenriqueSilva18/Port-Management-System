namespace Application.Services.ShippingAgent;

using Application.DTO.ShippingAgent;
using Domain.Model.ShippingAgent;
using Domain.Model.Shared; // Identifier, Address, CitizenId etc.
using Domain.IRepository.ShippingAgent;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

/**
 * Serviço de Aplicação para gerir Organizações (Organizations).
 */
public class OrganizationService
{
    private readonly IOrganizationRepository _organizationRepository;
    private readonly IRepresentativeRepository _representativeRepository; // Necessário para verificar/criar representantes

    public OrganizationService(IOrganizationRepository organizationRepository, IRepresentativeRepository representativeRepository)
    {
        _organizationRepository = organizationRepository;
        _representativeRepository = representativeRepository;
    }

    /**
     * Obtém todas as Organizações com os seus Representantes.
     */
    public virtual async Task<IEnumerable<OrganizationDTO>> GetAllAsync()
    {
        var organizations = await _organizationRepository.GetOrganizationsAsync();
        return OrganizationDTO.ToDTO(organizations);
    }

    /**
     * Obtém uma Organização pelo seu ID (string), incluindo Representantes.
     */
    public virtual async Task<OrganizationDTO> GetByIdAsync(string idValue)
    {
        Identifier id;
        try
        {
            id = new Identifier(idValue);
        }
        catch (ArgumentException)
        {
            return null; // Formato inválido
        }

        var organization = await _organizationRepository.GetOrganizationByIdAsync(id);

        return organization != null ? OrganizationDTO.ToDTO(organization) : null;
    }

    /**
     * Adiciona uma nova Organização e os seus Representantes iniciais.
     */
    public virtual async Task<OrganizationDTO> Add(OrganizationDTO dto, List<string> errorMessages)
    {
        Identifier id;
        try
        {
            // 1. Validar formato do ID da Organização
            id = new Identifier(dto.Id);
        }
        catch (ArgumentException ex)
        {
            errorMessages.Add("Formato de ID da Organização inválido: " + ex.Message);
            return null;
        }

        // 2. Verificar se Organização já existe
        bool orgExists = await _organizationRepository.OrganizationExists(id);
        if (orgExists)
        {
            errorMessages.Add($"Organização com ID '{dto.Id}' já existe.");
            return null;
        }

        // 3. Validar e Criar/Verificar Representantes do DTO
        if (dto.Representatives == null || !dto.Representatives.Any())
        {
            // Validação da regra de negócio da Entidade antes de a criar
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

            // Verificar se representante já existe GLOBALMENTE pelo CitizenId
            bool repExists = await _representativeRepository.RepresentativeExists(citizenId);
            if (repExists)
            {
                // Decisão: Falhar ou reutilizar? A US diz "register... representatives",
                // sugere criar novos. Falhar se já existir para evitar ambiguidades.
                errorMessages.Add($"Representante com Citizen ID '{repDto.CitizenId}' ('{repDto.Name}') já existe no sistema.");
                return null;
            }

            // Tentar criar a entidade Representante (validações internas ocorrerão)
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
         // Verificar duplicados DENTRO do pedido DTO (embora a entidade Organization já o faça)
        if (representativeEntities.GroupBy(r => r.CitizenId).Any(g => g.Count() > 1))
        {
            errorMessages.Add("O pedido contém representantes duplicados (mesmo Citizen ID).");
            return null;
        }


        // 4. Criar a entidade Organization (Aggregate Root)
        Organization organization;
        try
        {
            // O ToDomain aqui também criará o Address VO
            organization = OrganizationDTO.ToDomain(dto, representativeEntities);
        }
        catch (ArgumentException ex) // Validações do construtor (Nomes, prefixo ID, TaxNumber, Address, lista vazia...)
        {
            errorMessages.Add("Erro de validação ao criar Organização: " + ex.Message);
            return null;
        }

        // 5. Adicionar ao repositório (o repositório deve tratar de guardar o agregado e as entidades contidas)
        var savedOrganization = await _organizationRepository.Add(organization);

        // 6. Retornar DTO
        return OrganizationDTO.ToDTO(savedOrganization);
    }

    /**
     * Atualiza uma Organização existente (propriedades e lista de representantes).
     */
    public virtual async Task<bool> Update(string idValue, OrganizationDTO dto, List<string> errorMessages)
    {
        // 1. Validar correspondência de IDs
        if (idValue != dto.Id)
        {
            errorMessages.Add("Conflito no ID da Organização. O ID da rota não corresponde ao do objeto.");
            return false;
        }

        Identifier id;
        try
        {
            // 2. Validar formato do ID
            id = new Identifier(idValue);
        }
        catch (ArgumentException ex)
        {
            errorMessages.Add("Formato de ID da Organização inválido: " + ex.Message);
            return false;
        }

        // 3. Obter Agregado existente (incluindo representantes)
        var organization = await _organizationRepository.GetOrganizationByIdAsync(id);
        if (organization == null)
        {
            errorMessages.Add($"Organização com ID '{idValue}' não encontrada.");
            return false;
        }

        // 4. Atualizar propriedades simples e Address VO
        // CORRIGIDO: O bloco try-catch (linhas 180-188) foi substituído.
        // O OrganizationDomainTests mostra que os métodos de Update (ex: UpdateNames)
        // retornam 'bool false' em vez de lançar exceções.
        // O serviço deve verificar esses booleanos.
        try
        {
            // 1. Recriar VOs (que lançam exceção se inválidos)
            var newAddress = new Address(dto.Street, dto.City, dto.PostalCode, dto.Country);
            
            // NOTA: O TaxNumber é provavelmente imutável. 
            // A tentativa de o atualizar foi removida para corrigir o erro
            // 'Cannot resolve symbol 'UpdateTaxNumber''.
            // Se o TaxNumber PODE ser atualizado, a entidade Organization
            // precisa de um método 'public bool UpdateTaxNumber(TaxNumber newTaxNumber)'.
            // var newTaxNumber = new TaxNumber(dto.TaxNumber); // <- Removido


            // 2. Chamar métodos de update (que retornam bool)
            if (!organization.UpdateNames(dto.LegalName, dto.AlternativeName))
            {
                // O teste falhado (dto.LegalName = "") será apanhado aqui.
                errorMessages.Add("Erro de validação ao atualizar dados da Organização: Nomes inválidos.");
                return false;
            }
            
            // 3. Aplicar VOs (assumindo que também retornam bool)
            if (!organization.UpdateAddress(newAddress))
            {
                 errorMessages.Add("Erro de validação ao atualizar dados da Organização: Endereço inválido.");
                 return false;
            }
            
            // 4. A linha 'organization.UpdateTaxNumber(newTaxNumber);' foi removida.
        }
        catch (ArgumentException ex) // Apanha erros de 'new Address(...)'
        {
             errorMessages.Add("Erro de validação ao atualizar dados da Organização: " + ex.Message);
             return false;
        }


        // 5. Sincronizar Coleção de Representantes
        bool syncOk = await SynchronizeRepresentatives(organization, dto.Representatives, errorMessages);
        if (!syncOk)
        {
            return false; // Erro já adicionado em SynchronizeRepresentatives
        }

        // 6. Guardar alterações no repositório (deve atualizar agregado e relações)
        await _organizationRepository.Update(organization, errorMessages);

        return errorMessages.Count == 0;
    }

    // --- Métodos Helper ---

    /**
     * Helper para sincronizar a coleção de Representatives da entidade Organization
     * com base na lista de DTOs desejada.
     */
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

        // --- Remover ---
        var repsToRemove = currentReps
                           .Where(r => !desiredCitizenIds.Contains(r.CitizenId.Value))
                           .ToList();

        foreach (var repToRemove in repsToRemove)
        {
            // Tenta remover. A entidade valida se é o último.
            if (!organization.RemoveRepresentative(repToRemove.CitizenId))
            {
                 errorMessages.Add($"Não foi possível remover o representante com Citizen ID '{repToRemove.CitizenId.Value}'. A organização deve ter pelo menos um.");
                 return false;
            }
            // Decisão: Remover o representante do sistema globalmente?
            // Provavelmente não aqui, pode ser usado por outra entidade no futuro.
            // Apenas removemos a *associação* com esta organização.
        }

        // --- Adicionar ---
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

            // Verificar se o representante a adicionar já existe no sistema
            var existingRep = await _representativeRepository.GetRepresentativeByIdAsync(citizenId);

            Representative repToAdd;
            if (existingRep != null)
            {
                // Decisão: Reutilizar ou falhar? Se reutilizar, garante que os dados estão atualizados.
                // Por agora, vamos assumir que não se pode adicionar um representante existente a outra organização (?).
                // Vamos falhar para ser mais seguro, pode ser ajustado depois.
                // Alternativa: Simplesmente adicionar a referência: repToAdd = existingRep;
                 errorMessages.Add($"Tentativa de adicionar representante existente com Citizen ID '{dtoToAdd.CitizenId}' à organização.");
                 return false;
            }
            else
            {
                // Criar nova entidade Representative
                 try {
                     repToAdd = RepresentativeDTO.ToDomain(dtoToAdd);
                     // Importante: O repositório da Organization terá de saber
                     // que este Representative é NOVO e precisa ser inserido.
                 } catch (ArgumentException ex) {
                     errorMessages.Add($"Erro ao validar dados do novo representante '{dtoToAdd.Name}' (Citizen ID: {dtoToAdd.CitizenId}): {ex.Message}");
                     return false;
                 }
            }

            // Adicionar à coleção da organização (valida duplicados na própria coleção)
            if (!organization.AddRepresentative(repToAdd))
            {
                // Isto não deveria acontecer se a lógica acima estiver correta,
                // mas é uma salvaguarda.
                errorMessages.Add($"Falha ao adicionar representante '{repToAdd.Name}' (Citizen ID: {repToAdd.CitizenId}) à organização (possível duplicado interno?).");
                return false;
            }
        }

        return true; // Sincronização bem-sucedida (ou sem alterações)
    }
}