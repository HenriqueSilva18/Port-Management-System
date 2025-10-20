// ==========================================
// Application.DTO.ShippingAgent/OrganizationDTO.cs
// ==========================================
using Domain.Model.ShippingAgent;

namespace Application.DTO.ShippingAgent
{
	public class OrganizationDTO
	{
		// IDs/Identificação
		public string Identifier { get; set; }
		public string TaxNumber { get; set; }

		// Nomes
		public string LegalName { get; set; }
		public string AlternativeName { get; set; }

		// Morada
		public string Street { get; set; }
		public string PostalCode { get; set; }

		public OrganizationDTO() { }

		public OrganizationDTO(string identifier, string taxNumber, string legalName, string alternativeName, string street, string postalCode)
		{
			Identifier = identifier;
			TaxNumber = taxNumber;
			LegalName = legalName;
			AlternativeName = alternativeName;
			Street = street;
			PostalCode = postalCode;
		}

		public static OrganizationDTO ToDTO(Organization domain)
		{
			if (domain == null) return null;
			return new OrganizationDTO(
				domain.Identifier,
				domain.TaxNumber,
				domain.LegalName,
				domain.AlternativeName,
				domain.Street,
				domain.PostalCode
			);
		}

		public static IEnumerable<OrganizationDTO> ToDTO(IEnumerable<Organization> domains)
		{
			var list = new List<OrganizationDTO>();
			foreach (var d in domains) list.Add(ToDTO(d));
			return list;
		}

		public static Organization ToDomain(OrganizationDTO dto)
		{
			if (dto == null) return null;
			return new Organization(
				dto.Identifier,
				dto.TaxNumber,
				dto.LegalName,
				dto.AlternativeName,
				dto.Street,
				dto.PostalCode
			);
		}
	}
}
