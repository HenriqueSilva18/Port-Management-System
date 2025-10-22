namespace DataModel.Repository.Vessel; 

using Microsoft.EntityFrameworkCore;
using DataModel.Model.Vessel;      // VesselRecordDataModel
using DataModel.Mapper.Vessel;      // VesselRecordMapper
using Domain.Model.Vessel;      // VesselRecord, IMO
using Domain.IRepository.Vessel;  // IVesselRecordRepository
using Microsoft.EntityFrameworkCore.ChangeTracking;
using System.Collections.Generic;
using System.Threading.Tasks;
using System; 

public class VesselRecordRepository : GenericRepository<VesselRecord>, IVesselRecordRepository
{
    VesselRecordMapper _vesselRecordMapper;
    
    public VesselRecordRepository(PiraeusPortContext context, VesselRecordMapper mapper) : base(context!)
    {
        _vesselRecordMapper = mapper;
    }
    
    public async Task<IEnumerable<VesselRecord>> GetVesselRecordsAsync()
    {
        try {
            IEnumerable<VesselRecordDataModel> vesselDMs = await _context.Set<VesselRecordDataModel>()
                    .Include(v => v.VesselType) 
                    .ToListAsync();
            
            IEnumerable<VesselRecord> vesselRecords = _vesselRecordMapper.ToDomain(vesselDMs);

            return vesselRecords;
        }
        catch
        {
            throw;
        }
    }
    
    public async Task<VesselRecord> GetVesselRecordByImoAsync(IMO imo)
    {
        try {
            VesselRecordDataModel vesselDM = await _context.Set<VesselRecordDataModel>()
                    .Include(v => v.VesselType) 
                    .FirstAsync(c => c.IMO == imo.Value);
            
            VesselRecord vesselRecord = _vesselRecordMapper.ToDomain(vesselDM);

            return vesselRecord;
        }
        catch
        {
            return null; 
        }
    }
    
    public async Task<VesselRecord> Add(VesselRecord vesselRecord)
    {
        try {
            VesselRecordDataModel vesselTypeDataModel = _vesselRecordMapper.ToDataModel(vesselRecord);
            
            EntityEntry<VesselRecordDataModel> vesselTypeDataModelEntityEntry = 
                _context.Set<VesselRecordDataModel>().Add(vesselTypeDataModel);
            
            await _context.SaveChangesAsync();
            
            VesselRecordDataModel vesselRecordDataModelSaved = vesselTypeDataModelEntityEntry.Entity;
            VesselRecord vesselRecordSaved = _vesselRecordMapper.ToDomain(vesselRecordDataModelSaved);

            return vesselRecordSaved;    
        }
        catch
        {
            throw;
        }
    }
    
    public async Task<VesselRecord> Update(VesselRecord vesselRecord, List<string> errorMessages)
    {
        try {
            VesselRecordDataModel vesselRecordDataModel = await _context.Set<VesselRecordDataModel>()
                    .Include(v => v.VesselType) 
                    .FirstAsync(c => c.IMO == vesselRecord.GetIMO().Value);
            
            _vesselRecordMapper.UpdateDataModel(vesselRecordDataModel, vesselRecord);
            
            _context.Entry(vesselRecordDataModel).State = EntityState.Modified;
            
            await _context.SaveChangesAsync();
            
            return vesselRecord;
        }
        catch (DbUpdateConcurrencyException)
        {
            if (!await VesselRecordExists(vesselRecord.GetIMO()))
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
    
    public async Task<bool> VesselRecordExists(IMO imo)
    {
        return await _context.Set<VesselRecordDataModel>().AnyAsync(e => e.IMO == imo.Value);
    }
}