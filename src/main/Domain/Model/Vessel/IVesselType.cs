namespace Domain.Model.Vessel;

// Interface for the VesselType entity
public interface IVesselType 
{
    // Gets the name of the vessel type (Primary Key)
    string GetName();
    
    // Gets the description of the vessel type
    string GetDescription();
    
    // Gets the capacity (in TEU) of the vessel type
    int GetCapacity();

    // Gets the maximum number of rows
    int GetMaxRows();
    
    // Gets the maximum number of bays
    int GetMaxBays();
    
    // Gets the maximum number of tiers
    int GetMaxTier();
}