// ==========================================
// DataModel.Mapper.ShippingAgent/OrganizationMapper.cs
// ==========================================
using DataModel.Model.ShippingAgent;
using Domain.Factory;
using Domain.Model.ShippingAgent;

namespace DataModel.Mapper.ShippingAgent
{
	public class OrganizationMapper
	{
		private readonly IOrganizationFactory _factory;

		public OrganizationMapper(IOrganizationFactory factory)
		{
			_factory = factory;
		}

		public Organization ToDomain(OrganizationDataModel dataModel)
		{
			if (dataModel == null) return null;

			var domain = _factory.NewOrganization(
				dataModel.Identifier,
				dataModel.TaxNumber,
				dataModel.LegalName,
				dataModel.AlternativeName,
				dataModel.Street,
				dataModel.PostalCode
			);

			return domain;
		}

		public IEnumerable<Organization> ToDomain(IEnumerable<OrganizationDataModel> dataModels)
		{
			var list = new List<Organization>();
			foreach (var dm in dataModels) list.Add(ToDomain(dm));
			return list;
		}

		public OrganizationDataModel ToDataModel(Organization domain)
		{
			if (domain == null) return null;
			return new OrganizationDataModel(domain);
		}
	}
}
