using Domain.Model.Vessel;

namespace Domain.Factory
{
    public interface IVesselFactory
    {
        Vessel NewVessel(IMO id, string name, double length, double width, string vesselTypeName);
    }
}