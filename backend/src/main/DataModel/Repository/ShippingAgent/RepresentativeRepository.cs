namespace DataModel.Repository.ShippingAgent;

using Microsoft.EntityFrameworkCore;
using DataModel.Model.ShippingAgent; // RepresentativeDataModel
using DataModel.Mapper.ShippingAgent; // RepresentativeMapper
using Domain.Model.ShippingAgent;  // Representative
using Domain.Model.Shared;         // CitizenId
using Domain.IRepository.ShippingAgent; // IRepresentativeRepository
using Microsoft.EntityFrameworkCore.ChangeTracking;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Linq;
using System;


public class RepresentativeRepository : GenericRepository<Representative>, IRepresentativeRepository
{
    private readonly RepresentativeMapper _representativeMapper;

    public RepresentativeRepository(PiraeusPortContext context, RepresentativeMapper mapper) : base(context!)
    {
        _representativeMapper = mapper;
    }

    
    public async Task<IEnumerable<Representative>> GetRepresentativesAsync()
    {
        try
        {
            
            var repDMs = await _context.Set<RepresentativeDataModel>()
                                
                                     .ToListAsync();

            return _representativeMapper.ToDomain(repDMs);
        }
        catch { throw; }
    }

   
    public async Task<Representative> GetRepresentativeByIdAsync(CitizenId citizenId)
    {
        try
        {
            
            var repDM = await _context.Set<RepresentativeDataModel>()
                                    
                                    .FirstOrDefaultAsync(r => r.CitizenId == citizenId.Value);

            return _representativeMapper.ToDomain(repDM); 
        }
        catch { throw; }
    }

    
    public async Task<Representative> Add(Representative representative)
    {
        try
        {
            
            if (await RepresentativeExists(representative.GetId()))
            {
                 throw new InvalidOperationException($"Representative with Citizen ID '{representative.GetId().Value}' already exists.");
            }

            RepresentativeDataModel repDM = _representativeMapper.ToDataModel(representative);

          

            EntityEntry<RepresentativeDataModel> entry = _context.Set<RepresentativeDataModel>().Add(repDM);
            await _context.SaveChangesAsync();

            return _representativeMapper.ToDomain(entry.Entity);
        }
        catch { throw; }
    }

    public async Task<Representative> Update(Representative representative, List<string> errorMessages)
    {
        try
        {
            var repDM = await _context.Set<RepresentativeDataModel>()
                                    .FirstOrDefaultAsync(r => r.CitizenId == representative.GetId().Value);

            if (repDM == null)
            {
                errorMessages.Add("Not found");
                return null;
            }

            _representativeMapper.UpdateDataModel(repDM, representative);

            _context.Entry(repDM).State = EntityState.Modified;
            await _context.SaveChangesAsync();

            return representative; // Retorna a entidade de domínio original
        }
        catch (DbUpdateConcurrencyException)
        {
            if (!await RepresentativeExists(representative.GetId())) { errorMessages.Add("Not found"); }
            else { throw; }
            return null;
        }
        catch { throw; }
    }

   
    public async Task<bool> RepresentativeExists(CitizenId citizenId)
    {
        return await _context.Set<RepresentativeDataModel>().AnyAsync(r => r.CitizenId == citizenId.Value);
    }
}
