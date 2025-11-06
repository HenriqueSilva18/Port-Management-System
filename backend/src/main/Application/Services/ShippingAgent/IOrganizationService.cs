using Application.DTO.ShippingAgent;

namespace Application.Services.ShippingAgent
{
	public interface IOrganizationService
	{
		Task<OrganizationDTO> RegisterOrganizationAsync(OrganizationRegistrationDTO registration);
		Task<OrganizationDTO> GetOrganizationByTaxNumberAsync(string taxNumber);
		Task<IEnumerable<OrganizationDTO>> GetAllOrganizationsAsync();
	}
}
