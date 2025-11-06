namespace Domain.Factory.Vessel;

using Domain.Model.Vessel;

// Concrete implementation of the IVesselTypeFactory
public class VesselTypeFactory : IVesselTypeFactory
{
    // Creates a new VesselType by calling its constructor.
    public VesselType NewVesselType(string name, string description, int capacity, int maxRows, int maxBays, int maxTier)
    {
        return new VesselType(name, description, capacity, maxRows, maxBays, maxTier);
    }
}