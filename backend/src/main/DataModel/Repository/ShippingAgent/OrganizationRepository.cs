namespace DataModel.Repository.ShippingAgent;

using Microsoft.EntityFrameworkCore;
using DataModel.Model.ShippingAgent;
using DataModel.Mapper.ShippingAgent;
using Domain.Model.ShippingAgent;
using Domain.Model.Shared;
using Domain.IRepository.ShippingAgent;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Linq;

public class OrganizationRepository : GenericRepository<Organization>, IOrganizationRepository
{
    private readonly OrganizationMapper _organizationMapper;
    private readonly RepresentativeMapper _representativeMapper;

    public OrganizationRepository(PiraeusPortContext context, OrganizationMapper organizationMapper, RepresentativeMapper representativeMapper) : base(context!)
    {
        _organizationMapper = organizationMapper;
        _representativeMapper = representativeMapper;
    }

    public async Task<IEnumerable<Organization>> GetOrganizationsAsync()
    {
        var orgDMs = await _context.Set<OrganizationDataModel>()
            .Include(o => o.Address)
            .Include(o => o.Representatives)
            .ToListAsync();

        return _organizationMapper.ToDomain(orgDMs);
    }

   
    public async Task<Organization> GetOrganizationByIdAsync(Identifier id)
    {
        var orgDM = await _context.Set<OrganizationDataModel>()
            .Include(o => o.Address)
            .Include(o => o.Representatives)
            .FirstOrDefaultAsync(o => o.Identifier == id.Value);

        return _organizationMapper.ToDomain(orgDM);
    }

    public async Task<Organization> Add(Organization organization)
    {
        var orgDM = _organizationMapper.ToDataModel(organization);

        foreach (var repDomain in organization.GetRepresentatives())
        {
            var repDM = _representativeMapper.ToDataModel(repDomain);
            
            repDM.OrganizationId = orgDM.Identifier;
            orgDM.Representatives.Add(repDM);
        }

        if (orgDM.Address != null)
            _context.Entry(orgDM.Address).State = EntityState.Added;

        EntityEntry<OrganizationDataModel> entry = _context.Set<OrganizationDataModel>().Add(orgDM);
        await _context.SaveChangesAsync();

        await entry.Reference(o => o.Address).LoadAsync();
        await entry.Collection(o => o.Representatives).LoadAsync();

        return _organizationMapper.ToDomain(entry.Entity);
    }
    
    public async Task<string> GetLastOrganizationIdAsync()
    {
        // Order by the Identifier string descending and get the first one (the "highest" ID)
        return await _context.Set<OrganizationDataModel>()
            .OrderByDescending(o => o.Identifier)
            .Select(o => o.Identifier)
            .FirstOrDefaultAsync();
    }

    public async Task<Organization> Update(Organization organization, List<string> errorMessages)
    {
        var orgDM = await _context.Set<OrganizationDataModel>()
            .Include(o => o.Address)
            .Include(o => o.Representatives)
            .FirstOrDefaultAsync(o => o.Identifier == organization.GetId().Value);

        if (orgDM == null)
        {
            errorMessages.Add("Not found");
            return null;
        }

        _organizationMapper.UpdateDataModel(orgDM, organization);

        if (orgDM.Address != null)
            _context.Entry(orgDM.Address).State = EntityState.Modified;

        await SynchronizeRepresentatives(orgDM, organization);

        _context.Entry(orgDM).State = EntityState.Modified;
        await _context.SaveChangesAsync();

        return organization;
    }
    
    public async Task<Organization> FindByRepresentativeIdAsync(CitizenId citizenId)
    {
        var orgDM = await _context.Set<OrganizationDataModel>()
            .Include(o => o.Representatives)
            .Include(o => o.Address)
            .FirstOrDefaultAsync(o => o.Representatives.Any(r => r.CitizenId == citizenId.Value)); 
        
        return _organizationMapper.ToDomain(orgDM);
    }

    public async Task<bool> OrganizationExists(Identifier id)
        => await _context.Set<OrganizationDataModel>().AnyAsync(o => o.Identifier == id.Value);

    private async Task SynchronizeRepresentatives(OrganizationDataModel orgDM, Organization orgDomain)
    {
        var desired = orgDomain.GetRepresentatives().ToList();
        var desiredKeys = desired.Select(r => r.CitizenId.Value).ToHashSet();

        var current = orgDM.Representatives.ToList();

        // Remove
        foreach (var repDM in current.Where(r => !desiredKeys.Contains(r.CitizenId)).ToList())
        {
            orgDM.Representatives.Remove(repDM);
            _context.Entry(repDM).State = EntityState.Deleted;
        }

        // Add/Update
        foreach (var repDomain in desired)
        {
            var existing = current.FirstOrDefault(r => r.CitizenId == repDomain.CitizenId.Value);
            if (existing != null)
            {
                _representativeMapper.UpdateDataModel(existing, repDomain);
                _context.Entry(existing).State = EntityState.Modified;
            }
            else
            {
                var newDM = _representativeMapper.ToDataModel(repDomain);
                newDM.OrganizationId = orgDM.Identifier;
                orgDM.Representatives.Add(newDM);
                _context.Entry(newDM).State = EntityState.Added;
            }
        }

        await Task.CompletedTask;
    }
}
