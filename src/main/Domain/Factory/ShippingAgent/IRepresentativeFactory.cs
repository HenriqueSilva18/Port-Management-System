// ==========================================
// Domain.Factory/IRepresentativeFactory.cs
// ==========================================
using Domain.Model.ShippingAgent;

namespace Domain.Factory
{
	public interface IRepresentativeFactory
	{
		Representative NewRepresentative(string name, string citizenId, string nationality, string email, string phone, string organizationTaxNumber, bool isActive = true);
	}
}
