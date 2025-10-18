namespace Domain.Factory.Vessel;

using Domain.Model.Vessel;

public interface IVesselRecordFactory
{
    // Cria uma instância da entidade VesselRecord.
    VesselRecord NewVesselRecord(string imoValue, string name, string owner, IVesselType vesselType);
}