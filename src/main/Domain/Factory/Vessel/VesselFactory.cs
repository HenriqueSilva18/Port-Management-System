using Domain.Model.Vessel;

namespace Domain.Factory
{
    public class VesselFactory : IVesselFactory
    {
        public Vessel NewVessel(IMO id, string name, double length, double width, string vesselTypeName)
        {
            // Chama diretamente o construtor
            return new Vessel(id, name, length, width, vesselTypeName);
        }
    }
}