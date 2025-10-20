namespace Domain.IRepository.ShippingAgent;

using Domain.Model.ShippingAgent;
using Domain.Model.Shared; // Para CitizenId
using System.Collections.Generic;
using System.Threading.Tasks;

/**
 * Interface do Repositório para a entidade Representative.
 */
public interface IRepresentativeRepository : IGenericRepository<Representative>
{
	/**
     * Obtém uma lista de todos os Representantes.
     */
	Task<IEnumerable<Representative>> GetRepresentativesAsync();

	/**
     * Obtém um Representante pelo seu CitizenId (a chave).
     * @param citizenId O Value Object CitizenId a procurar.
     */
	Task<Representative> GetRepresentativeByIdAsync(CitizenId citizenId);

	/**
     * Adiciona um novo Representante.
     * Nota: A lógica de negócio pode ditar que representantes só são
     * adicionados através da agregação Organization.
     */
	Task<Representative> Add(Representative representative);

	/**
     * Atualiza um Representante existente.
     */
	Task<Representative> Update(Representative representative, List<string> errorMessages);

	/**
     * Verifica se um Representante existe pelo seu CitizenId.
     * @param citizenId O Value Object CitizenId a verificar.
     */
	Task<bool> RepresentativeExists(CitizenId citizenId);

	// Poderá ser útil adicionar métodos específicos, como:
	// Task<IEnumerable<Representative>> GetRepresentativesByOrganizationIdAsync(Identifier organizationId);
}
