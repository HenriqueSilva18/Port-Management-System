namespace DataModel.Mapper.Dock;

using Domain.Model.Dock;
using Domain.Model.Vessel;
using Domain.Factory.Dock;
using DataModel.Model.Dock;
using DataModel.Mapper.Vessel; 
using System.Collections.Generic;
using System.Linq;

// Mapper class to convert between DockDataModel and the Dock domain entity.
public class DockMapper
{
    private readonly IDockFactory _dockFactory;
    private readonly VesselTypeMapper _vesselTypeMapper;
    
    public DockMapper(IDockFactory dockFactory, VesselTypeMapper vesselTypeMapper)
    {
        _dockFactory = dockFactory;
        _vesselTypeMapper = vesselTypeMapper;
    }

    // Converts a DockDataModel (from database) into a Dock (domain entity).
    public Dock ToDomain(DockDataModel dataModel)
    {
        if (dataModel == null)
        {
            return null;
        }

        // 1. Convert the collection of related data models (VesselType)
        // to a collection of domain entities (IVesselType).
        ICollection<IVesselType> allowedVesselTypes = new List<IVesselType>();
        if (dataModel.AllowedVesselTypes != null)
        {
            allowedVesselTypes = _vesselTypeMapper.ToDomain(dataModel.AllowedVesselTypes)
                .Select(vt => (IVesselType)vt)
                .ToList();
        }

        // 2. Use the factory to create the Dock entity.
        Dock domainDock = _dockFactory.NewDock(
            dataModel.Id,
            dataModel.Location,
            dataModel.Name,
            dataModel.Length,
            dataModel.Depth,
            dataModel.MaxDraft,
            allowedVesselTypes
        );

        return domainDock;
    }

    // Converts an enumerable of DockDataModels into a list of Dock entities.
    public IEnumerable<Dock> ToDomain(IEnumerable<DockDataModel> dataModels)
    {
        if (dataModels == null)
        {
            return Enumerable.Empty<Dock>();
        }
        
        // Apply the ToDomain conversion to each item in the collection.
        return dataModels.Select(ToDomain).ToList();
    }
}