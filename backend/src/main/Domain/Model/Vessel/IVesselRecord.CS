namespace Domain.Model.Vessel;

public interface IVesselRecord 
{
    IMO GetIMO();
    string GetName();
    string GetOwner();
    IVesselType GetVesselType();
}