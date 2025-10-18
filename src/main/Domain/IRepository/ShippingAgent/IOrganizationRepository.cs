// ==========================================
// Domain.IRepository/IOrganizationRepository.cs
// ==========================================
using Domain.Model.ShippingAgent;

namespace Domain.IRepository
{
	public interface IOrganizationRepository : IGenericRepository<Organization>
	{
		Task<Organization?> GetByTaxNumberAsync(string taxNumber);
	}
}
