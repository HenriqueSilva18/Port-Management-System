namespace Domain.Factory.ShippingAgent;

using Domain.Model.ShippingAgent;
using Domain.Model.Shared; // Para Identifier, TaxNumber, Address
using System.Collections.Generic;

/**
 * Interface da Factory para a entidade Organization (Aggregate Root).
 */
public interface IOrganizationFactory
{
    /**
     * Cria uma nova instância da entidade Organization.
     * @param idValue O identificador (string, ex: "ORG1234567").
     * @param legalName Nome legal da organização.
     * @param alternativeName Nome alternativo.
     * @param taxNumberValue Número de identificação fiscal.
     * @param address O objeto de valor Address completo.
     * @param representatives Coleção inicial de representantes (deve conter pelo menos um).
     */
    Organization NewOrganization(string idValue, string legalName, string alternativeName, string taxNumberValue,
                                 Address address, ICollection<Representative> representatives);
}
