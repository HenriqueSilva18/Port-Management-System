using DataModel.Mapper.ShippingAgent;
using DataModel.Model.ShippingAgent;
using DataModel.Repository; // AbsanteeContext
using Domain.IRepository;
using Domain.Model.ShippingAgent;
using Microsoft.EntityFrameworkCore;

namespace DataModel.Repository.ShippingAgent
{
	public class RepresentativeRepository : GenericRepository<Representative>, IRepresentativeRepository
	{
		private readonly RepresentativeMapper _mapper;

		public RepresentativeRepository(AbsanteeContext context, RepresentativeMapper mapper) : base(context)
		{
			_mapper = mapper;
		}

		public async Task<IEnumerable<Representative>> GetByOrganizationAsync(string organizationTaxNumber)
		{
			var dms = await _context.Set<RepresentativeDataModel>()
									.Where(r => r.OrganizationTaxNumber == organizationTaxNumber)
									.ToListAsync();

			var list = new List<Representative>();
			foreach (var dm in dms) list.Add(_mapper.ToDomain(dm));
			return list;
		}

		// --- IMPORTANTE: mapear para DataModel no Add/AddAsync ---
		public new void Add(Representative entity)
		{
			var dm = _mapper.ToDataModel(entity);
			_context.Set<RepresentativeDataModel>().Add(dm);
		}

		public new async Task AddAsync(Representative entity)
		{
			var dm = _mapper.ToDataModel(entity);
			await _context.Set<RepresentativeDataModel>().AddAsync(dm);
		}

		public new Representative? GetById(object id)
		{
			if (id is Guid gid)
			{
				var dm = _context.Set<RepresentativeDataModel>().Find(gid);
				return _mapper.ToDomain(dm);
			}

			if (Guid.TryParse(id?.ToString(), out var parsed))
			{
				var dm = _context.Set<RepresentativeDataModel>().Find(parsed);
				return _mapper.ToDomain(dm);
			}

			return null;
		}

		public new async Task<Representative?> GetByIdAsync(object id)
		{
			if (id is Guid gid)
			{
				var dm = await _context.Set<RepresentativeDataModel>().FindAsync(gid);
				return _mapper.ToDomain(dm);
			}

			if (Guid.TryParse(id?.ToString(), out var parsed))
			{
				var dm = await _context.Set<RepresentativeDataModel>().FindAsync(parsed);
				return _mapper.ToDomain(dm);
			}

			return null;
		}
	}
}
