namespace DataModel.Model.Dock;

using System.ComponentModel.DataAnnotations;
using System.Collections.Generic;
using System.Linq;
using Domain.Model.Dock;
using Domain.Model.Vessel;
using DataModel.Model.Vessel;

public class DockDataModel
{
    [Key]
    public string Id { get; set; } 
    public string Location { get; set; }
    public string Name { get; set; }
    public double Length { get; set; }
    public double Depth { get; set; }
    public double MaxDraft { get; set; }
    
    public ICollection<VesselTypeDataModel> AvailableVesselTypes { get; set; }
    
    
    // Construtor público vazio, necessário para o Entity Framework.
    public DockDataModel() {}

    // Construtor para converter a entidade de Domínio para o DataModel.
    public DockDataModel(Dock dock)
    {
        Id = dock.GetId().Value; 
        Location = dock.GetLocation().Value; 
        Name = dock.GetName();
        Length = dock.GetLength();
        Depth = dock.GetDepth();
        MaxDraft = dock.GetMaxDraft();
        AvailableVesselTypes = new List<VesselTypeDataModel>();
    }
}