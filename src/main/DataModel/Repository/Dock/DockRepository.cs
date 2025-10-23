namespace DataModel.Repository.Dock; 

using Microsoft.EntityFrameworkCore;
using DataModel.Model.Dock;
using DataModel.Model.Vessel;
using DataModel.Mapper.Dock;
using Domain.Model.Dock;
using Domain.Model.Shared;
using Domain.IRepository.Dock;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Linq;
using System;
using DataModel.Mapper.Vessel;
using Domain.Factory.Dock;
using Domain.Factory.Vessel;

// Concrete implementation of the IDockRepository
public class DockRepository : GenericRepository<Dock>, IDockRepository
{
    private readonly DockMapper _dockMapper;
    private readonly VesselTypeMapper _vesselTypeMapper;
    
    public DockRepository(PiraeusPortContext context, IDockFactory dockFactory, IVesselTypeFactory vesselTypeFactory) : base(context!)
    {
        _vesselTypeMapper = new VesselTypeMapper(vesselTypeFactory);
        _dockMapper = new DockMapper(dockFactory, _vesselTypeMapper);
    }
    
    // Gets a list of all Docks.
    public async Task<IEnumerable<Dock>> GetAllAsync()
    {
        try 
        {
            IEnumerable<DockDataModel> dockDMs = await _context.Set<DockDataModel>()
                    .Include(d => d.AllowedVesselTypes) 
                    .ToListAsync();
            
            IEnumerable<Dock> docks = _dockMapper.ToDomain(dockDMs);

            return docks;
        }
        catch(Exception)
        {
            throw;
        }
    }
    
    // Gets a Dock by its unique Identifier.
    public async Task<Dock> GetByIdAsync(Identifier id)
    {
        try 
        {
            DockDataModel? dockDM = await _context.Set<DockDataModel>()
                    .Include(d => d.AllowedVesselTypes)
                    .FirstOrDefaultAsync(d => d.Id == id.Value);
            
            if (dockDM == null)
            {
                return null;
            }

            Dock dock = _dockMapper.ToDomain(dockDM);
            return dock;
        }
        catch(Exception)
        {
            throw;
        }
    }

    // Gets the last created Dock Id value (e.g., "DCK0000001")
    public async Task<string> GetLastDockIdValueAsync()
    {
        var lastIdString = await _context.Set<DockDataModel>()
            .OrderByDescending(d => d.Id) 
            .Select(d => d.Id)
            .FirstOrDefaultAsync();
        
        return lastIdString;
    }
    
    // Adds a new Dock.
    public async Task<Dock> Add(Dock dock)
    {
        try
        {
            DockDataModel dockDataModel = new DockDataModel(dock);
            await SynchronizeAllowedVesselTypes(dockDataModel, dock);
            EntityEntry<DockDataModel> entityEntry = _context.Set<DockDataModel>().Add(dockDataModel);
            
            return dock;
        }
        catch (Exception)
        {
            throw;
        }
    }
        
    // Updates an existing Dock.
    public async Task<Dock> Update(Dock dock, List<string> errorMessages)
    {
        try
        {
            var dataModel = await _context.Set<DockDataModel>()
                .Include(d => d.AllowedVesselTypes)
                .FirstOrDefaultAsync(d => d.Id == dock.Id.Value);

            if (dataModel == null)
            {
                errorMessages.Add("Dock not found.");
                return null;
            }

            dataModel.Name = dock.Name;
            dataModel.Location = dock.Location.Value;
            dataModel.Length = dock.Length;
            dataModel.Depth = dock.Depth;
            dataModel.MaxDraft = dock.MaxDraft;

            await SynchronizeAllowedVesselTypes(dataModel, dock);

            _context.Entry(dataModel).State = EntityState.Modified;
            
            return dock;
        }
        catch (DbUpdateConcurrencyException)
        {
            if (!await DockExistsAsync(dock.Id))
            {
                errorMessages.Add("Dock not found");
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
        
    // Checks if a Dock exists by its Identifier.
    public async Task<bool> DockExistsAsync(Identifier id)
    {
        return await _context.Set<DockDataModel>().AnyAsync(e => e.Id == id.Value);
    }

    // Searches for Docks based on optional filters.
    public async Task<IEnumerable<Dock>> SearchAsync(string? nameFilter, string? locationFilter, string? vesselTypeName)
    {
        try
        {
            IQueryable<DockDataModel> query = _context.Set<DockDataModel>()
                .Include(d => d.AllowedVesselTypes)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(nameFilter))
            {
                query = query.Where(d => d.Name.Contains(nameFilter));
            }

            if (!string.IsNullOrWhiteSpace(locationFilter))
            {
                query = query.Where(d => d.Location.Contains(locationFilter));
            }
            
            if (!string.IsNullOrWhiteSpace(vesselTypeName))
            {
                query = query.Where(d => d.AllowedVesselTypes.Any(vt => vt.Name == vesselTypeName));
            }

            IEnumerable<DockDataModel> dataModels = await query.ToListAsync();
            return _dockMapper.ToDomain(dataModels);
        }
        catch (Exception)
        {
            throw;
        }
    }
    
    // Helper to synchronize the M-M relationship
    private async Task SynchronizeAllowedVesselTypes(DockDataModel dockDataModel, Dock dockDomain)
    {
        var desiredTypeNames = dockDomain.GetAllowedVesselTypes()
                                         .Select(vt => vt.GetName())
                                         .ToHashSet();
        
        if (dockDataModel.AllowedVesselTypes == null)
        {
            dockDataModel.AllowedVesselTypes = new List<VesselTypeDataModel>();
        }

        var currentTypes = dockDataModel.AllowedVesselTypes;
        var currentTypeNames = currentTypes.Select(vt => vt.Name).ToHashSet();
        
        var typesToRemove = currentTypes
                            .Where(vtdm => !desiredTypeNames.Contains(vtdm.Name))
                            .ToList();
        
        foreach (var typeToRemove in typesToRemove)
        {
            dockDataModel.AllowedVesselTypes.Remove(typeToRemove);
        }
        
        var namesToAdd = desiredTypeNames
                         .Where(name => !currentTypeNames.Contains(name))
                         .ToList();

        if (namesToAdd.Any())
        {
            var typesToAdd = await _context.Set<VesselTypeDataModel>()
                                     .Where(vtdm => namesToAdd.Contains(vtdm.Name))
                                     .ToListAsync();
            
            foreach (var typeToAdd in typesToAdd)
            {
                dockDataModel.AllowedVesselTypes.Add(typeToAdd);
            }
        }
    }
}