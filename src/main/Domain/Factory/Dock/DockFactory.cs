namespace Domain.Factory.Dock;

using Domain.Model.Dock;
using Domain.Model.Vessel;
using System.Collections.Generic;

public class DockFactory : IDockFactory
{
    public Dock NewDock(string idValue, string locationValue, string name, double length, double depth, double maxDraft, ICollection<IVesselType> availableVesselTypes)
    {
        return new Dock(idValue, locationValue, name, length, depth, maxDraft, availableVesselTypes);
    }
}