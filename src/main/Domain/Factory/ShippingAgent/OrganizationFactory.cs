// Domain.Factory/OrganizationFactory.cs
using Domain.Model.ShippingAgent;

namespace Domain.Factory
{
	public class OrganizationFactory : IOrganizationFactory
	{
		public Organization NewOrganization(
			string identifier, string taxNumber, string legalName,
			string alternativeName, string street, string postalCode)
			=> new Organization(identifier, taxNumber, legalName, alternativeName, street, postalCode);
	}
}
