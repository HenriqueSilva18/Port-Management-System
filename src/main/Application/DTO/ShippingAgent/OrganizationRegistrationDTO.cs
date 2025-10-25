// ==========================================
// Application.DTO.ShippingAgent/OrganizationRegistrationDTO.cs
// (DTO específico para o registo inicial com pelo menos 1 Representative)
// ==========================================
namespace Application.DTO.ShippingAgent
{
	public class OrganizationRegistrationDTO
	{
		// Organization
		public string Identifier { get; set; }
		public string TaxNumber { get; set; }
		public string LegalName { get; set; }
		public string AlternativeName { get; set; }
		public string Street { get; set; }
		public string PostalCode { get; set; }
		public string City { get; set; } = default!;
		public string Country { get; set; } = default!;

		// Representatives (mín. 1)
		public List<RepresentativeDTO> Representatives { get; set; } = new List<RepresentativeDTO>();
	}
}
