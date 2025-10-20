// Domain.Factory/RepresentativeFactory.cs
using Domain.Model.ShippingAgent;

namespace Domain.Factory
{
	public class RepresentativeFactory : IRepresentativeFactory
	{
		public Representative NewRepresentative(
			string name, string citizenId, string nationality,
			string email, string phone, string organizationTaxNumber, bool isActive = true)
			=> new Representative(Guid.Empty, name, citizenId, nationality, email, phone, organizationTaxNumber, isActive);
	}
}
