// ==========================================
// DataModel.Model.ShippingAgent/OrganizationDataModel.cs
// ==========================================
using System.ComponentModel.DataAnnotations;
using Domain.Model.ShippingAgent;

namespace DataModel.Model.ShippingAgent
{
	public class OrganizationDataModel
	{
		// PK de negócio (TaxNumber). Podes também usar Identifier como PK, mas mantemos simples.
		[Key]
		[StringLength(50)]
		public string TaxNumber { get; set; }

		[StringLength(50)]
		public string Identifier { get; set; }

		[StringLength(200)]
		public string LegalName { get; set; }

		[StringLength(200)]
		public string AlternativeName { get; set; }

		[StringLength(200)]
		public string Street { get; set; }

		[StringLength(20)]
		public string PostalCode { get; set; }

		public virtual ICollection<RepresentativeDataModel> Representatives { get; set; }

		public OrganizationDataModel() { }

		public OrganizationDataModel(Organization domain)
		{
			TaxNumber = domain.TaxNumber;
			Identifier = domain.Identifier;
			LegalName = domain.LegalName;
			AlternativeName = domain.AlternativeName;
			Street = domain.Street;
			PostalCode = domain.PostalCode;
		}
	}
}
