using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using DDDSample1.Domain.ShippingAgents;
using Microsoft.EntityFrameworkCore;

namespace dddnetcore.Infrastructure.ShippingAgents
{
    public class ShippingAgentRepRepository : IShippingAgentRepRepository
    {
        private readonly DDDSample1DbContext _ctx;
        public ShippingAgentRepRepository(DDDSample1DbContext ctx) => _ctx = ctx;

        public async Task<ShippingAgentRepresentative> AddAsync(ShippingAgentRepresentative rep)
        {
            _ctx.Set<ShippingAgentRepresentative>().Add(rep);
            await _ctx.SaveChangesAsync();
            return rep;
        }

        public Task<ShippingAgentRepresentative> GetByIdAsync(ShippingAgentRepId id) =>
            _ctx.Set<ShippingAgentRepresentative>().FindAsync(id).AsTask();

        public async Task<ShippingAgentRepresentative> UpdateAsync(ShippingAgentRepresentative rep)
        {
            _ctx.Update(rep);
            await _ctx.SaveChangesAsync();
            return rep;
        }

        public async Task<ShippingAgentRepresentative> RemoveAsync(ShippingAgentRepresentative rep)
        {
            _ctx.Remove(rep);
            await _ctx.SaveChangesAsync();
            return rep;
        }

        public async Task<List<ShippingAgentRepresentative>> SearchAsync(ShippingAgentOrgId orgId, string q)
        {
            var set = _ctx.Set<ShippingAgentRepresentative>().AsQueryable();
            if (orgId != null) set = set.Where(r => r.OrganizationId == orgId);
            if (!string.IsNullOrWhiteSpace(q))
                set = set.Where(r => r.FullName.Contains(q) || r.Email.Value.Contains(q));
            return await set.AsNoTracking().ToListAsync();
        }

        public async Task<bool> EmailInUseAsync(string email, ShippingAgentRepId ignoreId = null)
        {
            var set = _ctx.Set<ShippingAgentRepresentative>().AsQueryable();
            if (ignoreId != null) set = set.Where(r => r.Id != ignoreId);
            return await set.AnyAsync(r => r.Email.Value == email);
        }
    }
}
