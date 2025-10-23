namespace Domain.Model.Dock;

using Domain.Model.Shared;
using Domain.Model.Vessel;
using System.Collections.Generic;

// Interface for the Dock entity
public interface IDock
{
    // Gets the Dock's identifier
    Identifier GetId();
    
    // Gets the Dock's location
    Location GetLocation();
    
    // Gets the Dock's name
    string GetName();
    
    // Gets the Dock's length
    double GetLength();
    
    // Gets the Dock's depth
    double GetDepth();
    
    // Gets the maximum draft
    double GetMaxDraft();
    
    // Gets a collection of vessel types that are allowed
    IEnumerable<IVesselType> GetAllowedVesselTypes();
}