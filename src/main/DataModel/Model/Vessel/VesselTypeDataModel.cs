using System.ComponentModel.DataAnnotations;
using Domain.Model.Vessel;

namespace DataModel.Model.Vessel
{
    public class VesselTypeDataModel
    {
        [Key] 
        [StringLength(100)] 
        public string Name { get; set; }

        public string Description { get; set; }
        
        public int Capacity { get; set; }
        public int MaxRows { get; set; }
        public int MaxBays { get; set; }
        public int MaxTier { get; set; }
        

        // Construtor público vazio, necessário para o Entity Framework.
        public VesselTypeDataModel() {}

        // Construtor para converter a entidade de Domínio para o DataModel.
        public VesselTypeDataModel(VesselType vesselType)
        {
            Name = vesselType.GetName();
            Description = vesselType.GetDescription();
            Capacity = vesselType.GetCapacity();
            MaxRows = vesselType.GetMaxRows();
            MaxBays = vesselType.GetMaxBays();
            MaxTier = vesselType.GetMaxTier();
        }
    }
}