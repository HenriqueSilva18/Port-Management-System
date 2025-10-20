namespace DataModel.Model.ShippingAgent;

using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Domain.Model.ShippingAgent; // Para aceder a Representative
using Domain.Model.Shared;      // Para aceder aos VOs (CitizenId, etc.)

/**
 * Classe DataModel para a entidade Representative.
 */
public class RepresentativeDataModel
{
    /**
     * Chave Primária. Armazena o valor string do Value Object CitizenId.
     */
    [Key]
    public string CitizenId { get; set; }

    /**
     * Nome do representante.
     */
    public string Name { get; set; }

    /**
     * Armazena o valor string do Value Object Nationality.
     */
    public string Nationality { get; set; }

    /**
     * Armazena o valor string do Value Object Email.
     */
    public string Email { get; set; }

    /**
     * Armazena o valor string do Value Object Phone.
     */
    public string Phone { get; set; }

    // --- Relacionamento com Organization (Chave Estrangeira) ---

    /**
     * Chave Estrangeira (FK) que aponta para a PK (Id) de OrganizationDataModel.
     */
    public string OrganizationId { get; set; }

    /**
     * Propriedade de Navegação para a Organização a que este Representante pertence.
     */
    [ForeignKey("OrganizationId")]
    public OrganizationDataModel Organization { get; set; }

    /**
     * Construtor público vazio, necessário para o Entity Framework.
     */
    public RepresentativeDataModel() { }

    /**
     * Construtor para converter a entidade de Domínio (Representative)
     * para este DataModel. Assume que a FK (OrganizationId) será definida
     * externamente pelo repositório ao gerir o relacionamento.
     */
    public RepresentativeDataModel(Representative representative)
    {
        // Mapeia os VOs para strings
        CitizenId = representative.GetId().Value; // GetId() retorna CitizenId
        Nationality = representative.GetNationality().Value;
        Email = representative.GetEmail().Value;
        Phone = representative.GetPhone().Value;

        // Mapeia propriedades simples
        Name = representative.GetName();

        // OrganizationId e Organization são geridos pelo EF através do relacionamento.
    }
}
