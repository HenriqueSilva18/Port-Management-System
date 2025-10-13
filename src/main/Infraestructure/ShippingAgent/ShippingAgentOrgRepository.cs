using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using DDDSample1.Domain.ShippingAgents;
using Microsoft.EntityFrameworkCore;

namespace dddnetcore.Infrastructure.ShippingAgents
{
    // Mirrors your other repos: simple EF repo + SaveChanges in DbContext
    public class ShippingAgentOrgRepository : IShippingAgentOrgRepository
    {
        private readonly DDDSample1DbContext _ctx;
        public ShippingAgentOrgRepository(DDDSample1DbContext ctx) => _ctx = ctx;

        public async Task<ShippingAgentOrganization> AddAsync(ShippingAgentOrganization org)
        {
            _ctx.Set<ShippingAgentOrganization>().Add(org);
            await _ctx.SaveChangesAsync();
            return org;
        }

        public async Task<List<ShippingAgentOrganization>> GetAllAsync() =>
            await _ctx.Set<ShippingAgentOrganization>().AsNoTracking().ToListAsync();

        public async Task<ShippingAgentOrganization> GetByIdAsync(ShippingAgentOrgId id) =>
            await _ctx.Set<ShippingAgentOrganization>().FindAsync(id);

        public async Task<ShippingAgentOrganization> UpdateAsync(ShippingAgentOrganization org)
        {
            _ctx.Update(org);
            await _ctx.SaveChangesAsync();
            return org;
        }

        public async Task<ShippingAgentOrganization> RemoveAsync(ShippingAgentOrganization org)
        {
            _ctx.Remove(org);
            await _ctx.SaveChangesAsync();
            return org;
        }

        public Task<bool> ExistsAsync(ShippingAgentOrgId id) =>
            _ctx.Set<ShippingAgentOrganization>().AnyAsync(x => x.Id == id);

        public Task<bool> ExistsByTaxNumberAsync(string taxNumber) =>
            _ctx.Set<ShippingAgentOrganization>().AnyAsync(x => x.TaxNumber == taxNumber);
    }
}
