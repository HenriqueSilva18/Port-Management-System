namespace Domain.Factory.Vessel;

using Domain.Model.Vessel;

// Concrete implementation of the IVesselRecordFactory
public class VesselRecordFactory : IVesselRecordFactory
{
    // Creates a new VesselRecord by calling its constructor.
    public VesselRecord NewVesselRecord(string imoValue, string name, string owner, IVesselType vesselType)
    {
        return new VesselRecord(imoValue, name, owner, vesselType);
    }
}