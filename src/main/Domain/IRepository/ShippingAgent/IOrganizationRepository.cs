namespace Domain.IRepository.ShippingAgent;

using Domain.Model.ShippingAgent;
using Domain.Model.Shared; // Para Identifier
using System.Collections.Generic;
using System.Threading.Tasks;

/**
 * Interface do Repositório para a entidade Organization.
 */
public interface IOrganizationRepository : IGenericRepository<Organization>
{
	/**
     * Obtém uma lista de todas as Organizações.
     * Deverá incluir os Representantes associados.
     */
	Task<IEnumerable<Organization>> GetOrganizationsAsync();

	/**
     * Obtém uma Organização pelo seu Identificador (a chave).
     * Deverá incluir os Representantes associados.
     * @param id O Value Object Identifier a procurar.
     */
	Task<Organization> GetOrganizationByIdAsync(Identifier id);

	/**
     * Adiciona uma nova Organização.
     */
	Task<Organization> Add(Organization organization);

	/**
     * Atualiza uma Organização existente.
     */
	Task<Organization> Update(Organization organization, List<string> errorMessages);

	/**
     * Verifica se uma Organização existe pelo seu Identificador.
     * @param id O Value Object Identifier a verificar.
     */
	Task<bool> OrganizationExists(Identifier id);
}
