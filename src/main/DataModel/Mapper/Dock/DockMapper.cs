namespace DataModel.Mapper.Dock;

using DataModel.Model.Dock;
using DataModel.Model.Vessel;
using DataModel.Mapper.Vessel;
using Domain.Model.Dock;
using Domain.Model.Vessel;
using Domain.Model.Shared;
using Domain.Factory.Dock;
using System.Collections.Generic;
using System.Linq;
using System;

public class DockMapper
{
    private readonly IDockFactory _dockFactory;
    private readonly VesselTypeMapper _vesselTypeMapper;
    
    public DockMapper(IDockFactory dockFactory, VesselTypeMapper vesselTypeMapper)
    {
        _dockFactory = dockFactory;
        _vesselTypeMapper = vesselTypeMapper;
    }
    
    // Converte um DockDataModel (Persistência) para um Dock (Domínio).
    public Dock ToDomain(DockDataModel dockDM)
    {
        if (dockDM == null)
        {
            return null;
        }
        
        ICollection<IVesselType> vesselTypesDomain = dockDM.AvailableVesselTypes
            .Select(vtdm => (IVesselType)_vesselTypeMapper.ToDomain(vtdm))
            .ToList();

        // Usar a factory para criar a entidade de domínio principal
        Dock dockDomain = _dockFactory.NewDock(
            dockDM.Id, 
            dockDM.Location, 
            dockDM.Name, 
            dockDM.Length,
            dockDM.Depth,
            dockDM.MaxDraft,
            vesselTypesDomain
        );
        
        return dockDomain;
    }
    
    // Converte uma lista de DockDataModel para uma lista de Dock.
    public IEnumerable<Dock> ToDomain(IEnumerable<DockDataModel> dockDMs)
    {
        return dockDMs.Select(dm => ToDomain(dm)).ToList();
    }
    
    // Converte um Dock (Domínio) para um DockDataModel (Persistência).
    public DockDataModel ToDataModel(Dock dock)
    {
        DockDataModel dockDataModel = new DockDataModel(dock);
        return dockDataModel;
    }
    
    // Atualiza um DockDataModel com os dados de um Dock (Domínio).
    public bool UpdateDataModel(DockDataModel dockDataModel, Dock dockDomain)
    {
        dockDataModel.Location = dockDomain.GetLocation().Value;
        dockDataModel.Name = dockDomain.GetName();
        dockDataModel.Length = dockDomain.GetLength();
        dockDataModel.Depth = dockDomain.GetDepth();
        dockDataModel.MaxDraft = dockDomain.GetMaxDraft();

        return true;
    }
}