namespace Domain.Factory.ShippingAgent;

using Domain.Model.ShippingAgent;
using Domain.Model.Shared; // Para VOs como CitizenId, Nationality, etc.

/**
 * Interface da Factory para a entidade Representative.
 */
public interface IRepresentativeFactory
{
    /**
     * Cria uma nova instância da entidade Representative.
     * @param name Nome completo.
     * @param citizenIdValue Número de identificação civil (chave).
     * @param nationalityValue Nacionalidade.
     * @param emailValue Endereço de email.
     * @param phoneValue Número de telefone.
     */
    Representative NewRepresentative(string name, string citizenIdValue, string nationalityValue, string emailValue, string phoneValue);
}
