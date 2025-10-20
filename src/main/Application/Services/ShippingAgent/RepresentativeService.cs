namespace Application.Services.ShippingAgent;

using Application.DTO.ShippingAgent;
using Domain.Model.ShippingAgent;
using Domain.Model.Shared; // Para CitizenId
using Domain.IRepository.ShippingAgent;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

/**
 * Serviço de Aplicação para gerir Representantes (Representatives).
 * Nota: Na lógica DDD, Representantes podem ser geridos principalmente
 * através do Aggregate Root Organization. Este serviço oferece acesso direto,
 * mas o seu uso (especialmente para Add/Delete) pode depender das regras gerais.
 */
public class RepresentativeService
{
    private readonly IRepresentativeRepository _representativeRepository;

    public RepresentativeService(IRepresentativeRepository representativeRepository)
    {
        _representativeRepository = representativeRepository;
    }

    /**
     * Obtém todos os Representantes.
     */
    public async Task<IEnumerable<RepresentativeDTO>> GetAllAsync()
    {
        var representatives = await _representativeRepository.GetRepresentativesAsync();
        return RepresentativeDTO.ToDTO(representatives);
    }

    /**
     * Obtém um Representante pelo seu CitizenId (string).
     */
    public async Task<RepresentativeDTO> GetByIdAsync(string citizenIdValue)
    {
        CitizenId citizenId;
        try
        {
            citizenId = new CitizenId(citizenIdValue);
        }
        catch (ArgumentException)
        {
            return null; // Formato de ID inválido
        }

        var representative = await _representativeRepository.GetRepresentativeByIdAsync(citizenId);

        return representative != null ? RepresentativeDTO.ToDTO(representative) : null;
    }

    /**
     * Adiciona um novo Representante.
     * CUIDADO: Adicionar representantes fora do contexto de uma Organização
     * pode violar regras de negócio se eles devem sempre pertencer a uma.
     */
    public async Task<RepresentativeDTO> Add(RepresentativeDTO dto, List<string> errorMessages)
    {
        CitizenId citizenId;
        try
        {
            // 1. Validar CitizenId (Value Object e chave)
            citizenId = new CitizenId(dto.CitizenId);
        }
        catch (ArgumentException ex)
        {
            errorMessages.Add("Formato de Citizen ID inválido: " + ex.Message);
            return null;
        }

        // 2. Verificar se já existe
        bool exists = await _representativeRepository.RepresentativeExists(citizenId);
        if (exists)
        {
            errorMessages.Add($"Representante com Citizen ID '{dto.CitizenId}' já existe.");
            return null;
        }

        // 3. Converter DTO para Domínio
        Representative representative;
        try
        {
            representative = RepresentativeDTO.ToDomain(dto);
        }
        catch (ArgumentException ex) // Validações do construtor (Nome, Email, etc.)
        {
            errorMessages.Add("Erro de validação ao criar Representante: " + ex.Message);
            return null;
        }

        // 4. Adicionar ao repositório
        var savedRepresentative = await _representativeRepository.Add(representative);

        // 5. Retornar DTO
        return RepresentativeDTO.ToDTO(savedRepresentative);
    }

    /**
     * Atualiza um Representante existente (tipicamente, apenas contactos).
     */
    public async Task<bool> Update(string citizenIdValue, RepresentativeDTO dto, List<string> errorMessages)
    {
        // 1. Validar correspondência de IDs
        if (citizenIdValue != dto.CitizenId)
        {
            errorMessages.Add("Conflito no Citizen ID. O ID da rota não corresponde ao do objeto.");
            return false;
        }

        CitizenId citizenId;
        try
        {
            // 2. Validar formato do ID
            citizenId = new CitizenId(citizenIdValue);
        }
        catch (ArgumentException ex)
        {
            errorMessages.Add("Formato de Citizen ID inválido: " + ex.Message);
            return false;
        }

        // 3. Obter entidade existente
        var representative = await _representativeRepository.GetRepresentativeByIdAsync(citizenId);
        if (representative == null)
        {
            errorMessages.Add($"Representante com Citizen ID '{citizenIdValue}' não encontrado.");
            return false;
        }

        // 4. Aplicar atualizações (apenas contacto, via método da entidade)
        try
        {
            // O DTO não atualiza diretamente, chama o método de domínio
            if (!representative.UpdateContact(dto.Email, dto.Phone))
            {
                 // A validação falhou dentro de UpdateContact (novos VOs Email/Phone inválidos)
                 errorMessages.Add("Erro ao atualizar contactos: Email ou Telefone inválido.");
                 return false;
            }
        }
        catch (ArgumentException ex) // Se UpdateContact lançar exceções inesperadas
        {
             errorMessages.Add("Erro de validação na atualização de contacto: " + ex.Message);
            return false;
        }


        // 5. Guardar alterações
        await _representativeRepository.Update(representative, errorMessages);

        return errorMessages.Count == 0;
    }

    // Nota: A remoção de um Representante provavelmente deve ser feita
    // através do OrganizationService para garantir as regras do agregado.
}
