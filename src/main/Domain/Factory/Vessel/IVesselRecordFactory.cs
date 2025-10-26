namespace Domain.Factory.Vessel;

using Domain.Model.Vessel;

// Interface for the VesselRecord Factory
public interface IVesselRecordFactory
{
    // Creates a new instance of VesselRecord
    VesselRecord NewVesselRecord(string imoValue, string name, string owner, IVesselType vesselType);
}