// ==========================================
// DataModel.Model.ShippingAgent/RepresentativeDataModel.cs
// ==========================================
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Domain.Model.ShippingAgent;

namespace DataModel.Model.ShippingAgent
{
	public class RepresentativeDataModel
	{
		[Key]
		public Guid Id { get; set; }

		[StringLength(150)]
		public string Name { get; set; }

		[StringLength(60)]
		public string CitizenID { get; set; }

		[StringLength(80)]
		public string Nationality { get; set; }

		[StringLength(150)]
		public string Email { get; set; }

		[StringLength(50)]
		public string Phone { get; set; }

		[ForeignKey(nameof(Organization))]
		[StringLength(50)]
		public string OrganizationTaxNumber { get; set; }

		public bool IsActive { get; set; }

		public virtual OrganizationDataModel Organization { get; set; }

		public RepresentativeDataModel() { }

		public RepresentativeDataModel(Representative domain)
		{
			Id = domain.Id;
			Name = domain.Name;
			CitizenID = domain.CitizenID;
			Nationality = domain.Nationality;
			Email = domain.Email;
			Phone = domain.Phone;
			OrganizationTaxNumber = domain.OrganizationTaxNumber;
			IsActive = domain.IsActive;
		}
	}
}
