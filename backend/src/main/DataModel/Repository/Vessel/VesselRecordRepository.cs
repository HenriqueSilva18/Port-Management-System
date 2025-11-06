using Domain.Factory.Vessel;

namespace DataModel.Repository.Vessel; 

using Microsoft.EntityFrameworkCore;
using DataModel.Model.Vessel;      
using DataModel.Mapper.Vessel;     
using Domain.Model.Vessel;     
using Domain.IRepository.Vessel;  
using Microsoft.EntityFrameworkCore.ChangeTracking;
using System.Collections.Generic;
using System.Threading.Tasks;

// Concrete implementation of the VesselRecordRepository.
public class VesselRecordRepository : GenericRepository<VesselRecord>, IVesselRecordRepository
{
    private readonly VesselRecordMapper _vesselRecordMapper;
    private readonly IVesselRecordFactory _vesselRecordFactory;
    private readonly IVesselTypeRepository _vesselTypeRepository;
    
    public VesselRecordRepository(PiraeusPortContext context, IVesselRecordFactory factory, IVesselTypeRepository _vesselTypeRepository) : base(context!)
    {
        _vesselRecordFactory = factory;
        _vesselRecordMapper = new VesselRecordMapper(_vesselRecordFactory,_vesselTypeRepository);
    }
    
    public async Task<IEnumerable<VesselRecord>> GetVesselRecordsAsync()
    {
        try {
            IEnumerable<VesselRecordDataModel> vesselDMs = await _context.Set<VesselRecordDataModel>()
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
    
    // Searches for vessel records, by IMO number.
    public async Task<IEnumerable<VesselRecord>> SearchVesselRecordsByIMO(string? imo)
    {
        try {
            // Start with the base queryable set
            IQueryable<VesselRecordDataModel> query = _context.Set<VesselRecordDataModel>().AsQueryable();

            // Dynamically add 'WHERE' clauses if filters are provided
            if (!string.IsNullOrWhiteSpace(imo))
            {
                query = query.Where(v => v.IMO.Contains(imo));
            }

            // Execute the query against the database
            IEnumerable<VesselRecordDataModel> dataModels = await query.ToListAsync();

            // Map and return the results
            return _vesselRecordMapper.ToDomain(dataModels);
        }
        catch (Exception)
        {
            throw;
        }
    }
    
    // Searches for vessel records, by name.
    public async Task<IEnumerable<VesselRecord>> SearchVesselRecordsByName(string? name)
    {
        try
        {
            // Start with the base queryable set
            IQueryable<VesselRecordDataModel> query = _context.Set<VesselRecordDataModel>().AsQueryable();

            // Dynamically add 'WHERE' clauses if filters are provided
            if (!string.IsNullOrWhiteSpace(name))
            {
                query = query.Where(v => v.Name.Contains(name));
            }

            // Execute the query against the database
            IEnumerable<VesselRecordDataModel> dataModels = await query.ToListAsync();

            // Map and return the results
            return _vesselRecordMapper.ToDomain(dataModels);
        }
        catch (Exception)
        {
            throw;
        }
    }
    
    // Searches for vessel records, by operator.
    public async Task<IEnumerable<VesselRecord>> SearchVesselRecordsByOperator(string? op)
    {
        try
        {
            // Start with the base queryable set
            IQueryable<VesselRecordDataModel> query = _context.Set<VesselRecordDataModel>().AsQueryable();

            // Dynamically add 'WHERE' clauses if filters are provided
            if (!string.IsNullOrWhiteSpace(op))
            {
                query = query.Where(v => v.Owner.Contains(op));
            }

            // Execute the query against the database
            IEnumerable<VesselRecordDataModel> dataModels = await query.ToListAsync();

            // Map and return the results
            return _vesselRecordMapper.ToDomain(dataModels);
        }
        catch (Exception)
        {
            throw;
        }
    }
}