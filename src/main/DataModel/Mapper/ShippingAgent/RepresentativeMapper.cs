// ==========================================
// DataModel.Mapper.ShippingAgent/RepresentativeMapper.cs
// ==========================================
using DataModel.Model.ShippingAgent;
using Domain.Factory;
using Domain.Model.ShippingAgent;

namespace DataModel.Mapper.ShippingAgent
{
	public class RepresentativeMapper
	{
		private readonly IRepresentativeFactory _factory;

		public RepresentativeMapper(IRepresentativeFactory factory)
		{
			_factory = factory;
		}

		public Representative ToDomain(RepresentativeDataModel dataModel)
		{
			if (dataModel == null) return null;

			var tmp = _factory.NewRepresentative(
				dataModel.Name,
				dataModel.CitizenID,
				dataModel.Nationality,
				dataModel.Email,
				dataModel.Phone,
				dataModel.OrganizationTaxNumber,
				dataModel.IsActive
			);

			return new Representative(
				dataModel.Id,
				tmp.Name,
				tmp.CitizenID,
				tmp.Nationality,
				tmp.Email,
				tmp.Phone,
				tmp.OrganizationTaxNumber,
				tmp.IsActive
			);
		}

		public IEnumerable<Representative> ToDomain(IEnumerable<RepresentativeDataModel> dataModels)
		{
			var list = new List<Representative>();
			foreach (var dm in dataModels) list.Add(ToDomain(dm));
			return list;
		}

		public RepresentativeDataModel ToDataModel(Representative domain)
		{
			if (domain == null) return null;
			return new RepresentativeDataModel(domain);
		}
	}
}
