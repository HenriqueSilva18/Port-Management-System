using Domain.Model.Vessel;

namespace Domain.Factory
{
    public interface IVesselTypeFactory
    {
        VesselType NewVesselType(string name, string description);
    }
}