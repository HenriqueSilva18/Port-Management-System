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
    
    [ForeignKey("VesselTypeName")]
    public VesselTypeDataModel VesselType { get; set; }
    
    // Construtor público vazio, necessário para o Entity Framework.
    public VesselRecordDataModel() {}
    
    // Construtor para converter a entidade de Domínio para o DataModel.
    public VesselRecordDataModel(VesselRecord vesselRecord)
    {
        IMO = vesselRecord.GetIMO().Value; 
        
        Name = vesselRecord.GetName();
        Owner = vesselRecord.GetOwner();
        
        VesselTypeName = vesselRecord.GetVesselType().GetName();
    }
}