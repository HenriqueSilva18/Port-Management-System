using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace DataModel.Model.Resource
{
    [Table("PhysicalResourceRequiredStaff")]
    public class PhysicalResourceRequiredStaffDataModel
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [MaxLength(20)]
        public string ResourceCode { get; set; } = default!;

        [Required]
        [MaxLength(20)]
        public string QualificationCode { get; set; } = default!;

        [Required]
        public int Count { get; set; }

        [ForeignKey(nameof(ResourceCode))]
        public PhysicalResourceDataModel Resource { get; set; } = default!;
    }
}