namespace Application.DTO.ShippingAgent;

using Domain.Model.ShippingAgent;
using Domain.Model.Shared; // Para aceder aos VOs
using System.Collections.Generic;
using System.Linq;

/**
 * Data Transfer Object (DTO) for the Representative entity.
 */
public class RepresentativeDTO
{
    /**
     * O número de identificação civil (CitizenId).
     * Atua como a chave de negócio para o Representante.
     */
    public string CitizenId { get; set; }

    /**
     * Nome do representante.
     */
    public string Name { get; set; }

    /**
     * Nacionalidade (Value Object).
     */
    public string Nationality { get; set; }

    /**
     * Email (Value Object).
     */
    public string Email { get; set; }

    /**
     * Telefone (Value Object).
     */
    public string Phone { get; set; }

    /**
     * Construtor vazio para serialização.
     */
    public RepresentativeDTO() { }

    /**
     * Construtor completo.
     */
    public RepresentativeDTO(string citizenId, string name, string nationality, string email, string phone)
    {
        CitizenId = citizenId;
        Name = name;
        Nationality = nationality;
        Email = email;
        Phone = phone;
    }

    /**
     * Converte uma entidade de domínio Representative para RepresentativeDTO.
     */
    public static RepresentativeDTO ToDTO(Representative representative)
    {
        if (representative == null) return null;

        return new RepresentativeDTO(
            representative.GetId().Value, // Usa GetId() que retorna CitizenId
            representative.GetName(),
            representative.GetNationality().Value,
            representative.GetEmail().Value,
            representative.GetPhone().Value
        );
    }

    /**
     * Converte uma lista de entidades de domínio Representative para uma lista de RepresentativeDTO.
     */
    public static IEnumerable<RepresentativeDTO> ToDTO(IEnumerable<Representative> representatives)
    {
        return representatives.Select(ToDTO).ToList();
    }

    /**
     * Converte um RepresentativeDTO de volta para uma entidade de domínio Representative.
     */
    public static Representative ToDomain(RepresentativeDTO dto)
    {
        // A validação ocorrerá dentro do construtor da entidade Representative.
        return new Representative(
            dto.Name,
            dto.CitizenId,
            dto.Nationality,
            dto.Email,
            dto.Phone
        );
    }

     /**
     * Atualiza uma entidade de domínio Representative existente com dados de um RepresentativeDTO.
     * Tipicamente, apenas a informação de contacto seria atualizável.
     */
    public static Representative UpdateToDomain(Representative representative, RepresentativeDTO dto)
    {
        // O CitizenId (chave) e Nome/Nacionalidade não são tipicamente atualizados aqui.
        representative.UpdateContact(dto.Email, dto.Phone);
        return representative;
    }
}

