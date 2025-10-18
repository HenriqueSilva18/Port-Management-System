namespace DataModel.Repository.Vessel; 

using Microsoft.EntityFrameworkCore;
using DataModel.Model.Vessel;
using DataModel.Mapper.Vessel;
using Domain.Model.Vessel;
using Domain.IRepository.Vessel;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using System.Collections.Generic;
using System.Threading.Tasks;
using System; 

public class VesselTypeRepository : GenericRepository<VesselType>, IVesselTypeRepository
{
    VesselTypeMapper _vesselTypeMapper;
    
    public VesselTypeRepository(AbsanteeContext context, VesselTypeMapper mapper) : base(context!)
    {
        _vesselTypeMapper = mapper;
    }
    
    public async Task<IEnumerable<VesselType>> GetVesselTypesAsync()
    {
        try {
            IEnumerable<VesselTypeDataModel> vesselTypesDataModel = await _context.Set<VesselTypeDataModel>()
                    .ToListAsync();
            
            IEnumerable<VesselType> vesselTypes = _vesselTypeMapper.ToDomain(vesselTypesDataModel);

            return vesselTypes;
        }
        catch
        {
            throw;
        }
    }
    
    public async Task<VesselType> GetVesselTypeByNameAsync(string name)
    {
        try {
            VesselTypeDataModel vesselTypeDataModel = await _context.Set<VesselTypeDataModel>()
                    .FirstAsync(c => c.Name == name);
            
            VesselType vesselType = _vesselTypeMapper.ToDomain(vesselTypeDataModel);

            return vesselType;
        }
        catch
        {
            return null; throw;
        }
    }
    
    public async Task<VesselType> Add(VesselType vesselType)
    {
        try {
            VesselTypeDataModel vesselTypeDataModel = _vesselTypeMapper.ToDataModel(vesselType);
            
            EntityEntry<VesselTypeDataModel> vesselTypeDataModelEntityEntry = _context.Set<VesselTypeDataModel>().Add(vesselTypeDataModel);
            
            await _context.SaveChangesAsync();
            
            VesselTypeDataModel vesselTypeDataModelSaved = vesselTypeDataModelEntityEntry.Entity;
            VesselType vesselTypeSaved = _vesselTypeMapper.ToDomain(vesselTypeDataModelSaved);

            return vesselTypeSaved;    
        }
        catch
        {
            throw;
        }
    }
    
    public async Task<VesselType> Update(VesselType vesselType, List<string> errorMessages)
    {
        try {
            VesselTypeDataModel vesselTypeDataModel = await _context.Set<VesselTypeDataModel>()
                    .FirstAsync(c => c.Name == vesselType.Name);
            
            _vesselTypeMapper.UpdateDataModel(vesselTypeDataModel, vesselType);
            
            _context.Entry(vesselTypeDataModel).State = EntityState.Modified;
            
            await _context.SaveChangesAsync();

            return vesselType;
        }
        catch (DbUpdateConcurrencyException)
        {
            if (!await VesselTypeExists(vesselType.Name))
            {
                errorMessages.Add("Not found");
                return null;
            }
            else
            {
                throw;
            }
        }
        catch
        {
            throw;
        }
    }

    public async Task<bool> VesselTypeExists(string name)
    {
        return await _context.Set<VesselTypeDataModel>().AnyAsync(e => e.Name == name);
    }
}