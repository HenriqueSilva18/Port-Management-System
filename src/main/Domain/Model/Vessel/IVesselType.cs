namespace Domain.Model.Vessel;

public interface IVesselType 
{
    string GetName();
    string GetDescription();
    int GetCapacity();
    int GetMaxRows();
    int GetMaxBays();
    int GetMaxTier();
}