namespace DataModel.Model.Vessel;

using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Domain.Model.Vessel;

public class VesselRecordDataModel
{
    [Key]
    public string IMO { get; set; } 
    public string Name { get; set; }
    public string Owner { get; set; }
    public string VesselTypeName { get; set; }
    
    public VesselRecordDataModel() {}
    
    public VesselRecordDataModel(VesselRecord vesselRecord)
    {
        IMO = vesselRecord.IMO.ToString(); 
        
        Name = vesselRecord.Name;
        Owner = vesselRecord.Owner;
        
        VesselTypeName = vesselRecord.VesselType.GetName();
    }
}