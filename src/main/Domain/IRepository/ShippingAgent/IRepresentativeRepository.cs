// ==========================================
// Domain.IRepository/IRepresentativeRepository.cs
// ==========================================
using Domain.Model.ShippingAgent;

namespace Domain.IRepository
{
	public interface IRepresentativeRepository : IGenericRepository<Representative>
	{
		Task<IEnumerable<Representative>> GetByOrganizationAsync(string organizationTaxNumber);
	}
}
