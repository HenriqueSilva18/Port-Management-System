namespace Domain.Factory.ShippingAgent;

using Domain.Model.ShippingAgent;
using Domain.Model.Shared;
using System.Collections.Generic;

/**
 * Implementação da Factory para a entidade Organization.
 */
public class OrganizationFactory : IOrganizationFactory
{
    /**
     * Cria uma nova instância da entidade Organization.
     */
    public Organization NewOrganization(string idValue, string legalName, string alternativeName, string taxNumberValue,
                                        Address address, ICollection<Representative> representatives)
    {
        // Delega a criação (e toda a validação, incluindo regras de negócio)
        // para o construtor da entidade Organization (Aggregate Root).
        return new Organization(idValue, legalName, alternativeName, taxNumberValue, address, representatives);
    }
}
