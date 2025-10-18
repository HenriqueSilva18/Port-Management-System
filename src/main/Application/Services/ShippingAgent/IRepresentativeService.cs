
using Application.DTO.ShippingAgent;

namespace Application.Services.ShippingAgent
{
	public interface IRepresentativeService
	{
		Task<RepresentativeDTO> CreateRepresentativeAsync(RepresentativeDTO dto);
		Task<RepresentativeDTO> UpdateRepresentativeAsync(RepresentativeDTO dto);
		Task<bool> DeactivateRepresentativeAsync(Guid id);
		Task<IEnumerable<RepresentativeDTO>> GetByOrganizationAsync(string organizationTaxNumber);
	}
}
