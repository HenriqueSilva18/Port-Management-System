using Domain.Model.Vessel;

namespace Domain.Factory
{
    public class VesselTypeFactory : IVesselTypeFactory
    {
        public VesselType NewVesselType(string name, string description)
        {
            // Chama diretamente o construtor, tal como o seu ColaboratorFactory
            return new VesselType(name, description);
        }
    }
}