namespace DataModel.Mapper.ShippingAgent;

using DataModel.Model.ShippingAgent; // Para RepresentativeDataModel
using Domain.Model.ShippingAgent;  // Para Representative
using Domain.Factory.ShippingAgent; // Para IRepresentativeFactory
using System.Collections.Generic;
using System.Linq;

/**
 * Mapper para a entidade Representative.
 */
public class RepresentativeMapper
{
    private readonly IRepresentativeFactory _representativeFactory;

    public RepresentativeMapper(IRepresentativeFactory representativeFactory)
    {
        _representativeFactory = representativeFactory;
    }

    /**
     * Converte um RepresentativeDataModel (Persistência) para um Representative (Domínio).
     */
    public Representative ToDomain(RepresentativeDataModel repDM)
    {
        if (repDM == null) return null;

        // Usa a factory para recriar a entidade de domínio.
        // A factory chama o construtor, que recria os VOs a partir das strings.
        Representative repDomain = _representativeFactory.NewRepresentative(
            repDM.Name,
            repDM.CitizenId, // Passa a string CitizenId (chave)
            repDM.Nationality,
            repDM.Email,
            repDM.Phone
        );

        // A chave (CitizenId) é um VO criado dentro da factory.

        return repDomain;
    }

    /**
     * Converte uma lista de RepresentativeDataModel para uma lista de Representative.
     */
    public IEnumerable<Representative> ToDomain(IEnumerable<RepresentativeDataModel> repDMs)
    {
        return repDMs.Select(dm => ToDomain(dm)).ToList();
    }

    /**
     * Converte um Representative (Domínio) para um RepresentativeDataModel (Persistência).
     */
    public RepresentativeDataModel ToDataModel(Representative representative)
    {
        // Delega para o construtor do DataModel.
        RepresentativeDataModel repDataModel = new RepresentativeDataModel(representative);
        return repDataModel;
    }

    /**
     * Atualiza um RepresentativeDataModel (gerido pelo DbContext) com
     * os dados de um Representative (Domínio).
     * Atualiza apenas propriedades que podem mudar (ex: contactos).
     */
    public bool UpdateDataModel(RepresentativeDataModel repDataModel, Representative repDomain)
    {
        // A chave (CitizenId) e Nome/Nacionalidade não mudam.
        repDataModel.Email = repDomain.GetEmail().Value;
        repDataModel.Phone = repDomain.GetPhone().Value;
        repDataModel.Name = repDomain.GetName(); // Assumindo que o nome pode ser corrigido
        repDataModel.Nationality = repDomain.GetNationality().Value; // Assumindo que a nacionalidade pode ser corrigida

        // A FK OrganizationId é gerida pelo relacionamento no EF Core.

        return true; // Segue o padrão dos mappers fornecidos
    }
}
