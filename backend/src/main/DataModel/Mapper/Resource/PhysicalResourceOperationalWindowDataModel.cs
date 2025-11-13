using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace DataModel.Model.Resource
{
    [Table("PhysicalResourceOperationalWindow")]
    public class PhysicalResourceOperationalWindowDataModel
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [MaxLength(20)]
        public string ResourceCode { get; set; } = default!;

        [Required]
        public int DayOfWeek { get; set; } 
        [Required]
        public int StartMinutes { get; set; } 
        [Required]
        public int EndMinutes { get; set; }

        [ForeignKey(nameof(ResourceCode))]
        public PhysicalResourceDataModel Resource { get; set; } = default!;
    }
}