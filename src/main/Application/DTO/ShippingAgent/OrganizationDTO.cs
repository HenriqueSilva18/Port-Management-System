
namespace Application.DTO.ShippingAgent;

using Domain.Model.ShippingAgent;
using Domain.Model.Shared; // Para aceder aos VOs
using System.Collections.Generic;
using System.Linq;

/**
 * Data Transfer Object (DTO) for the Organization entity.
 */
public class OrganizationDTO
{
    /**
     * O Identificador (Value Object) da organização (ex: "ORG1234567").
     */
    public string Id { get; set; }

    /**
     * Nome legal da organização.
     */
    public string LegalName { get; set; }

    /**
     * Nome alternativo da organização.
     */
    public string AlternativeName { get; set; }

    /**
     * Número de identificação fiscal (Value Object).
     */
    public string TaxNumber { get; set; }

    // Propriedades "achatadas" (flattened) do Value Object Address
    public string Street { get; set; }
    public string City { get; set; }
    public string PostalCode { get; set; }
    public string Country { get; set; }

    /**
     * Lista de DTOs dos representantes associados a esta organização.
     */
    public ICollection<RepresentativeDTO> Representatives { get; set; }

    /**
     * Construtor vazio para serialização.
     */
    public OrganizationDTO() {
        Representatives = new List<RepresentativeDTO>(); // Inicializar a lista
    }

    /**
     * Construtor completo (exemplo, pode não ser usado diretamente).
     */
    public OrganizationDTO(string id, string legalName, string alternativeName, string taxNumber,
                           string street, string city, string postalCode, string country,
                           ICollection<RepresentativeDTO> representatives)
    {
        Id = id;
        LegalName = legalName;
        AlternativeName = alternativeName;
        TaxNumber = taxNumber;
        Street = street;
        City = city;
        PostalCode = postalCode;
        Country = country;
        Representatives = representatives ?? new List<RepresentativeDTO>();
    }

    /**
     * Converte uma entidade de domínio Organization para OrganizationDTO.
     */
    public static OrganizationDTO ToDTO(Organization organization)
    {
        if (organization == null) return null;

        var address = organization.GetAddress();

        return new OrganizationDTO {
            Id = organization.GetId().Value,
            LegalName = organization.GetLegalName(),
            AlternativeName = organization.GetAlternativeName(),
            TaxNumber = organization.GetTaxNumber().Value,
            Street = address.Street,
            City = address.City,
            PostalCode = address.PostalCode,
            Country = address.Country,
            // Converte a lista de entidades Representative para DTOs
            Representatives = RepresentativeDTO.ToDTO(organization.GetRepresentatives()).ToList()
        };
    }

    /**
     * Converte uma lista de entidades de domínio Organization para uma lista de OrganizationDTO.
     */
    public static IEnumerable<OrganizationDTO> ToDTO(IEnumerable<Organization> organizations)
    {
        return organizations.Select(ToDTO).ToList();
    }

    /**
     * Converte um OrganizationDTO de volta para uma entidade de domínio Organization.
     * Nota: Requer que a coleção de objetos 'Representative' de domínio
     * seja fornecida pela camada de serviço.
     */
    public static Organization ToDomain(OrganizationDTO dto, ICollection<Representative> representatives)
    {
        // Cria o Address VO a partir das propriedades do DTO
        var address = new Address(dto.Street, dto.City, dto.PostalCode, dto.Country);

        // A validação ocorrerá dentro do construtor da entidade Organization.
        return new Organization(
            dto.Id,
            dto.LegalName,
            dto.AlternativeName,
            dto.TaxNumber,
            address,
            representatives // A coleção de objetos de domínio é passada aqui
        );
    }

    /**
     * Atualiza as propriedades simples de uma entidade de domínio Organization
     * com base nos dados de um OrganizationDTO.
     * * Nota: A atualização da *coleção* de Representatives (Adicionar/Remover)
     * deve ser tratada pela camada de Serviço.
     */
    public static Organization UpdateToDomain(Organization organization, OrganizationDTO dto)
    {
        // O Id (chave) não é atualizado.
        // O TaxNumber também não é tipicamente atualizado.
        organization.UpdateNames(dto.LegalName, dto.AlternativeName);

        // Cria e atualiza o Address VO
        var newAddress = new Address(dto.Street, dto.City, dto.PostalCode, dto.Country);
        organization.UpdateAddress(newAddress);

        // A atualização da coleção (Representatives) é deixada para o Application Service.

        return organization;
    }
}
