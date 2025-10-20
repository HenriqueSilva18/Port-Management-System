namespace Domain.Factory.ShippingAgent;

using Domain.Model.ShippingAgent;
using Domain.Model.Shared;

/**
 * Implementação da Factory para a entidade Representative.
 */
public class RepresentativeFactory : IRepresentativeFactory
{
    /**
     * Cria uma nova instância da entidade Representative.
     */
    public Representative NewRepresentative(string name, string citizenIdValue, string nationalityValue, string emailValue, string phoneValue)
    {
        // Delega a criação (e toda a validação) para o construtor da entidade.
        return new Representative(name, citizenIdValue, nationalityValue, emailValue, phoneValue);
    }
}
