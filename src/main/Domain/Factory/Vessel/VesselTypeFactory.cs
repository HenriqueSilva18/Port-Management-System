using Domain.Model.Vessel;

namespace Domain.Factory.Vessel;

public class VesselTypeFactory : IVesselTypeFactory
{
    public VesselType NewVesselType(string name, string description, int capacity, int maxRows, int maxBays, int maxTier)
    {
        return new VesselType(name, description, capacity, maxRows, maxBays, maxTier);
    }
}