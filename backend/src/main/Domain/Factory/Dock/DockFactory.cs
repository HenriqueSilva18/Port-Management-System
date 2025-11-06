namespace Domain.Factory.Dock;

using Domain.Model.Dock;
using Domain.Model.Shared;
using Domain.Model.Vessel;
using System.Collections.Generic;

// Concrete implementation of the IDockFactory
public class DockFactory : IDockFactory
{
    // Creates a new Dock by calling its constructor.
    public Dock NewDock(
        string idValue, 
        string locationValue, 
        string name, 
        double length, 
        double depth, 
        double maxDraft, 
        ICollection<IVesselType> allowedVesselTypes)
    {
        // 1. Create Value Objects from primitives
        Identifier id = new Identifier(idValue);
        Location location = new Location(locationValue);
        
        // 2. Call the entity constructor with the validated VOs
        return new Dock(id, location, name, length, depth, maxDraft, allowedVesselTypes);
    }
}