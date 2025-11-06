namespace Domain.Factory.Dock;

using Domain.Model.Dock;
using Domain.Model.Shared;
using Domain.Model.Vessel;
using System.Collections.Generic;

// Interface for the Dock Factory
public interface IDockFactory
{
    // Creates a new instance of the Dock entity from primitive values
    Dock NewDock(
        string idValue, 
        string locationValue, 
        string name, 
        double length, 
        double depth, 
        double maxDraft, 
        ICollection<IVesselType> allowedVesselTypes
    );
}