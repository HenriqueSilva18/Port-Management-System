namespace Domain.IRepository.ShippingAgent;

using Domain.Model.ShippingAgent;
using Domain.Model.Shared; 
using System.Collections.Generic;
using System.Threading.Tasks;


public interface IOrganizationRepository : IGenericRepository<Organization>
{
	
	Task<IEnumerable<Organization>> GetOrganizationsAsync();

	
	Task<Organization> GetOrganizationByIdAsync(Identifier id);

	
	Task<Organization> Add(Organization organization);

	
	Task<Organization> Update(Organization organization, List<string> errorMessages);
	
	Task<Organization> FindByRepresentativeIdAsync(CitizenId citizenId);
	
	Task<bool> OrganizationExists(Identifier id);
	
	Task<string> GetLastOrganizationIdAsync();
}
