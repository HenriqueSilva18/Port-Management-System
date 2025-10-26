namespace DataModel.Repository.Vessel;

using Microsoft.EntityFrameworkCore;
using DataModel.Model.Vessel;
using DataModel.Mapper.Vessel;
using Domain.Model.Vessel;
using Domain.IRepository.Vessel;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Domain.Factory.Vessel;

// Concrete implementation of the IVesselTypeRepository.
public class VesselTypeRepository : GenericRepository<VesselType>, IVesselTypeRepository
{
    private readonly VesselTypeMapper _vesselTypeMapper;
    private readonly IVesselTypeFactory _vesselTypeFactory;
    
    public VesselTypeRepository(PiraeusPortContext context, IVesselTypeFactory factory) : base(context!)
    {
        _vesselTypeFactory = factory;
        _vesselTypeMapper = new VesselTypeMapper(_vesselTypeFactory);
    }

    // Gets all vessel types
    public async Task<IEnumerable<VesselType>> GetAllAsync()
    {
        try
        {
            IEnumerable<VesselTypeDataModel> dataModels = await _context.Set<VesselTypeDataModel>()
                .ToListAsync();

            return _vesselTypeMapper.ToDomain(dataModels);
        }
        catch (Exception)
        {
            throw;
        }
    }

    // Gets a vessel type by its natural Primary Key (Name)
    public async Task<VesselType?> GetByNameAsync(string name)
    {
        try
        {
            VesselTypeDataModel? dataModel = await _context.Set<VesselTypeDataModel>()
                .SingleOrDefaultAsync(v => v.Name == name);

            if (dataModel == null)
            {
                return null; // Return null if not found
            }

            return _vesselTypeMapper.ToDomain(dataModel);
        }
        catch (Exception)
        {
            throw;
        }
    }
    
    public VesselType? GetByName(string name)
    {
        try
        {
            // Use the synchronous version
            VesselTypeDataModel? dataModel = _context.Set<VesselTypeDataModel>()
                .SingleOrDefault(v => v.Name == name);

            if (dataModel == null)
            {
                return null; // Return null if not found
            }

            return _vesselTypeMapper.ToDomain(dataModel);
        }
        catch (Exception)
        {
            throw;
        }
    }

    // Checks if a vessel type with the specified name already exists
    public async Task<bool> VesselTypeExistsAsync(string name)
    {
        try
        {
            return await _context.Set<VesselTypeDataModel>()
                .AnyAsync(v => v.Name == name);
        }
        catch (Exception)
        {
            throw;
        }
    }

    // Adds a new VesselType
    public async Task<VesselType> Add(VesselType vesselType)
    {
        try
        {
            VesselTypeDataModel dataModel = _vesselTypeMapper.ToDataModel(vesselType);
            
            var entityEntry = await _context.Set<VesselTypeDataModel>().AddAsync(dataModel);
            
            await _context.SaveChangesAsync();

            VesselTypeDataModel savedDataModel = entityEntry.Entity;
            return _vesselTypeMapper.ToDomain(savedDataModel);
        }
        catch (Exception)
        {
            throw;
        }
    }

    // Updates an existing VesselType
    public async Task<VesselType> Update(VesselType vesselType, List<string> errorMessages)
    {
        try
        {
            // 1. Find the existing entity in the database
            VesselTypeDataModel dataModel = await _context.Set<VesselTypeDataModel>()
                .FirstAsync(v => v.Name == vesselType.Name);
    
            // 2. Use the mapper to update the fields of the tracked entity
            _vesselTypeMapper.UpdateDataModel(dataModel, vesselType);

            // 3. Mark the entity as Modified
            _context.Entry(dataModel).State = EntityState.Modified;

            // 4. Save changes
            await _context.SaveChangesAsync();

            return vesselType; // Return the updated domain object
        }
        catch (DbUpdateConcurrencyException)
        {
            if (!await VesselTypeExistsAsync(vesselType.Name))
            {
                errorMessages.Add("VesselType not found");
                return null;
            }
            else
            {
                throw;
            }
        }
        catch (Exception)
        {
            throw;
        }
    }
    
    // Searches for vessel types, filtering by name and/or description.
    public async Task<IEnumerable<VesselType>> SearchAsync(string? nameFilter, string? descriptionFilter)
    {
        try
        {
            // Start with the base queryable set
            IQueryable<VesselTypeDataModel> query = _context.Set<VesselTypeDataModel>().AsQueryable();

            // Dynamically add 'WHERE' clauses if filters are provided
            if (!string.IsNullOrWhiteSpace(nameFilter))
            {
                query = query.Where(v => v.Name.Contains(nameFilter));
            }

            if (!string.IsNullOrWhiteSpace(descriptionFilter))
            {
                query = query.Where(v => v.Description.Contains(descriptionFilter));
            }

            // Execute the query against the database
            IEnumerable<VesselTypeDataModel> dataModels = await query.ToListAsync();

            // Map and return the results
            return _vesselTypeMapper.ToDomain(dataModels);
        }
        catch (Exception)
        {
            throw;
        }
    }
}