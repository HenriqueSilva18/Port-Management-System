namespace Domain.Factory.Vessel;

using Domain.Model.Vessel;

public interface IVesselTypeFactory
{
    // Cria uma instância da entidade VesselType.
    VesselType NewVesselType(string name, string description, int capacity, int maxRows, int maxBays, int maxTier);
}