namespace Domain.Factory.Vessel;

using Domain.Model.Vessel;

// Interface for the VesselType Factory
public interface IVesselTypeFactory
{
    // Creates a new instance of VesselType
    VesselType NewVesselType(string name, string description, int capacity, int maxRows, int maxBays, int maxTier);
}