using Application.DTO.ShippingAgent;

namespace Application.Services.ShippingAgent
{
    /// <summary>
    /// Gestão de Representatives SEM OrganizationId no DTO.
    /// A associação é dada pela rota (organizationIdentifier).
    /// </summary>
    public interface IRepresentativeService
    {
        Task<IEnumerable<RepresentativeDTO>> GetByOrganizationAsync(string organizationIdentifier);

        Task<RepresentativeDTO?> GetByIdAsync(string organizationIdentifier, string citizenId);

        Task<RepresentativeDTO?> CreateAsync(string organizationIdentifier, RepresentativeDTO dto, List<string> errors);

        Task<bool> UpdateContactAsync(string organizationIdentifier, string citizenId, RepresentativeDTO dto, List<string> errors);

        Task<bool> DeactivateAsync(string organizationIdentifier, string citizenId, List<string> errors);
    }
}