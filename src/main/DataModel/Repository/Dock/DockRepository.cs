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

public class DockRepository : GenericRepository<Dock>, IDockRepository
{
    DockMapper _dockMapper;
    
    public DockRepository(PiraeusPortContext context, DockMapper mapper) : base(context!)
    {
        _dockMapper = mapper;
    }
    
    // Obtém uma lista de todas as Docas.
    public async Task<IEnumerable<Dock>> GetDocksAsync()
    {
        try {
            IEnumerable<DockDataModel> dockDMs = await _context.Set<DockDataModel>()
                    .Include(d => d.AvailableVesselTypes) 
                    .ToListAsync();
            
            IEnumerable<Dock> docks = _dockMapper.ToDomain(dockDMs);

            return docks;
        }
        catch
        {
            throw;
        }
    }
    
    // Obtém uma Doca pelo seu ‘id’.
    public async Task<Dock> GetDockByIdAsync(Identifier id)
    {
        try {
            DockDataModel dockDM = await _context.Set<DockDataModel>()
                    .Include(d => d.AvailableVesselTypes) 
                    .FirstAsync(d => d.Id == id.Value);
            
            Dock dock = _dockMapper.ToDomain(dockDM);

            return dock;
        }
        catch
        {
            return null; 
        }
    }
    
    // Adiciona uma nova Doca.
    public async Task<Dock> Add(Dock dock)
    {
        try {
            DockDataModel dockDataModel = _dockMapper.ToDataModel(dock);
            
            ICollection<string> typeNames = dock.GetAvailableVesselTypes()
                                                .Select(vt => vt.GetName())
                                                .ToList();
            
            ICollection<VesselTypeDataModel> vesselTypesDM = await _context.Set<VesselTypeDataModel>()
                    .Where(vtdm => typeNames.Contains(vtdm.Name))
                    .ToListAsync();
            
            dockDataModel.AvailableVesselTypes = vesselTypesDM;
            
            EntityEntry<DockDataModel> dockDataModelEntityEntry = 
                _context.Set<DockDataModel>().Add(dockDataModel);
            
            await _context.SaveChangesAsync();
            
            DockDataModel dockDataModelSaved = dockDataModelEntityEntry.Entity;
            Dock dockSaved = _dockMapper.ToDomain(dockDataModelSaved);

            return dockSaved;    
        }
        catch
        {
            throw;
        }
    }
    
    // Atualiza uma Doca existente.
    public async Task<Dock> Update(Dock dock, List<string> errorMessages)
    {
        try {
            DockDataModel dockDataModel = await _context.Set<DockDataModel>()
                    .Include(d => d.AvailableVesselTypes) 
                    .FirstAsync(d => d.Id == dock.GetId().Value);
            
            _dockMapper.UpdateDataModel(dockDataModel, dock);
            
            await SynchronizeAvailableVesselTypes(dockDataModel, dock);
            
            _context.Entry(dockDataModel).State = EntityState.Modified;
            
            await _context.SaveChangesAsync();
            
            return dock;
        }
        catch (DbUpdateConcurrencyException)
        {
            if (!await DockExists(dock.GetId()))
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
    
    // Verifica se uma Doca existe pelo seu ‘id’.
    public async Task<bool> DockExists(Identifier id)
    {
        return await _context.Set<DockDataModel>().AnyAsync(e => e.Id == id.Value);
    }
    
    // Helper para sincronizar o relacionamento M-M
    private async Task SynchronizeAvailableVesselTypes(DockDataModel dockDataModel, Dock dockDomain)
    {
        var desiredTypeNames = dockDomain.GetAvailableVesselTypes()
                                         .Select(vt => vt.GetName())
                                         .ToHashSet();
        
        var currentTypes = dockDataModel.AvailableVesselTypes;
        var currentTypeNames = currentTypes.Select(vt => vt.Name).ToHashSet();
        
        var typesToRemove = currentTypes
                            .Where(vtdm => !desiredTypeNames.Contains(vtdm.Name))
                            .ToList();
        
        foreach (var typeToRemove in typesToRemove)
        {
            dockDataModel.AvailableVesselTypes.Remove(typeToRemove);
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
                dockDataModel.AvailableVesselTypes.Add(typeToAdd);
            }
        }
    }
}