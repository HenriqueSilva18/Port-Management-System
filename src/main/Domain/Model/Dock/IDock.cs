namespace Domain.Model.Dock;

using Domain.Model.Shared;
using Domain.Model.Vessel;
using System.Collections.Generic;

public interface IDock
{
    Identifier GetId();
    Location GetLocation();
    string GetName();
    double GetLength();
    double GetDepth();
    double GetMaxDraft();
    
    IEnumerable<IVesselType> GetAvailableVesselTypes();
}