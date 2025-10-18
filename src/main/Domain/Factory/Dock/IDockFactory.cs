namespace Domain.Factory.Dock;

using Domain.Model.Dock;
using Domain.Model.Vessel;
using System.Collections.Generic;

public interface IDockFactory
{
    // Cria uma instância da entidade Dock.
    Dock NewDock(string idValue, string locationValue, string name, double length, double depth, double maxDraft, ICollection<IVesselType> availableVesselTypes);
}