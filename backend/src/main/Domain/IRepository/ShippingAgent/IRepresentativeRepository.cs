namespace Domain.IRepository.ShippingAgent;

using Domain.Model.ShippingAgent;
using Domain.Model.Shared; 
using System.Collections.Generic;
using System.Threading.Tasks;


public interface IRepresentativeRepository : IGenericRepository<Representative>
{
	
	Task<IEnumerable<Representative>> GetRepresentativesAsync();

	
	Task<Representative> GetRepresentativeByIdAsync(CitizenId citizenId);

	
	Task<Representative> Add(Representative representative);

	
	Task<Representative> Update(Representative representative, List<string> errorMessages);

	
	Task<bool> RepresentativeExists(CitizenId citizenId);

	
}
