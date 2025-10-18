using Domain.Model.Vessel;

namespace Domain.Factory.Vessel;

public class VesselRecordFactory : IVesselRecordFactory
{
    public VesselRecord NewVesselRecord(string imoValue, string name, string owner, IVesselType vesselType)
    {
        return new VesselRecord(imoValue, name, owner, vesselType);
    }
}