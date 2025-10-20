using DataModel.Mapper.ShippingAgent;
using DataModel.Model.ShippingAgent;
using DataModel.Repository; // AbsanteeContext
using Domain.IRepository;
using Domain.Model.ShippingAgent;
using Microsoft.EntityFrameworkCore;

namespace DataModel.Repository.ShippingAgent
{
	public class OrganizationRepository : GenericRepository<Organization>, IOrganizationRepository
	{
		private readonly OrganizationMapper _mapper;

		public OrganizationRepository(AbsanteeContext context, OrganizationMapper mapper) : base(context)
		{
			_mapper = mapper;
		}

		public async Task<Organization?> GetByTaxNumberAsync(string taxNumber)
		{
			try
			{
				var dm = await _context.Set<OrganizationDataModel>().FindAsync(taxNumber);
				return _mapper.ToDomain(dm);
			}
			catch
			{
				return null;
			}
		}

		// --- IMPORTANTE: mapear para DataModel no Add/AddAsync ---
		public new void Add(Organization entity)
		{
			var dm = _mapper.ToDataModel(entity);
			_context.Set<OrganizationDataModel>().Add(dm);
		}

		public new async Task AddAsync(Organization entity)
		{
			var dm = _mapper.ToDataModel(entity);
			await _context.Set<OrganizationDataModel>().AddAsync(dm);
		}

		public new Organization? GetById(object id)
		{
			var key = id?.ToString();
			if (string.IsNullOrWhiteSpace(key)) return null;
			// reusar método async de forma síncrona
			var dm = _context.Set<OrganizationDataModel>().Find(key);
			return _mapper.ToDomain(dm);
		}

		public new async Task<Organization?> GetByIdAsync(object id)
		{
			var key = id?.ToString();
			if (string.IsNullOrWhiteSpace(key)) return null;
			return await GetByTaxNumberAsync(key);
		}
	}
}
