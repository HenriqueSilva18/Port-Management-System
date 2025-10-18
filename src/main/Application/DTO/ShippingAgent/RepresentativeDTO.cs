// ==========================================
// Application.DTO.ShippingAgent/RepresentativeDTO.cs
// ==========================================
using Domain.Model.ShippingAgent;

namespace Application.DTO.ShippingAgent
{
	public class RepresentativeDTO
	{
		public Guid Id { get; set; }                 // PK técnica
		public string Name { get; set; }
		public string CitizenID { get; set; }
		public string Nationality { get; set; }
		public string Email { get; set; }
		public string Phone { get; set; }

		// Associação exata a 1 Organization (FK de negócio)
		public string OrganizationTaxNumber { get; set; }

		// Gestão (US 2.2.6)
		public bool IsActive { get; set; }

		public RepresentativeDTO() { }

		public RepresentativeDTO(Guid id, string name, string citizenId, string nationality, string email, string phone, string organizationTaxNumber, bool isActive)
		{
			Id = id;
			Name = name;
			CitizenID = citizenId;
			Nationality = nationality;
			Email = email;
			Phone = phone;
			OrganizationTaxNumber = organizationTaxNumber;
			IsActive = isActive;
		}

		public static RepresentativeDTO ToDTO(Representative domain)
		{
			if (domain == null) return null;
			return new RepresentativeDTO(
				domain.Id,
				domain.Name,
				domain.CitizenID,
				domain.Nationality,
				domain.Email,
				domain.Phone,
				domain.OrganizationTaxNumber,
				domain.IsActive
			);
		}

		public static IEnumerable<RepresentativeDTO> ToDTO(IEnumerable<Representative> domains)
		{
			var list = new List<RepresentativeDTO>();
			foreach (var d in domains) list.Add(ToDTO(d));
			return list;
		}

		public static Representative ToDomain(RepresentativeDTO dto)
		{
			if (dto == null) return null;
			return new Representative(
				dto.Id == Guid.Empty ? Guid.NewGuid() : dto.Id,
				dto.Name,
				dto.CitizenID,
				dto.Nationality,
				dto.Email,
				dto.Phone,
				dto.OrganizationTaxNumber,
				dto.IsActive
			);
		}
	}
}
