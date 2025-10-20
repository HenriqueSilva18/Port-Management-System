// ==========================================
// Domain.Factory/IOrganizationFactory.cs
// ==========================================
using Domain.Model.ShippingAgent;

namespace Domain.Factory
{
	public interface IOrganizationFactory
	{
		Organization NewOrganization(string identifier, string taxNumber, string legalName, string alternativeName, string street, string postalCode);
	}
}
