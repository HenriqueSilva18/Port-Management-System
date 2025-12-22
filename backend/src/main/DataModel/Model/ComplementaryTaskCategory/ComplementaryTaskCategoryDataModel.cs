using System.ComponentModel.DataAnnotations;

namespace DataModel.Model.ComplementaryTaskCategory
{
    public class ComplementaryTaskCategoryDataModel
    {
        [Key]
        [MaxLength(10)]
        public string Code { get; set; }
        
        [Required]
        [MaxLength(100)]
        public string Name { get; set; }
        
        [MaxLength(500)]
        public string Description { get; set; }
        
        public int? DefaultDurationMinutes { get; set; }
    }
}
