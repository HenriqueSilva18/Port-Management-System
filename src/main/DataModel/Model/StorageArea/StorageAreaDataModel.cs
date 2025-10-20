using System.ComponentModel.DataAnnotations;
using Domain.Model.Shared;

namespace DataModel.Model
{
    public class StorageAreaDataModel
    {
        [Key]
        public string Id { get; set; }
        
        [Required]
        public string Name { get; set; }
        
        public string Location { get; set; }
        
        public int Type { get; set; }
        
        public int MaximumCapacityTEUs { get; set; }
        
        public int CurrentOccupancyTEUs { get; set; }
        
        public string ServedDockIds { get; set; }
        
        public string DockDistances { get; set; }
    }
}