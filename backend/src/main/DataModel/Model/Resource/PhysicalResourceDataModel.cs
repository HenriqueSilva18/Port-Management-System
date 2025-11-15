using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using DataModel.Model.Qualification;

namespace DataModel.Model.Resource
{
    [Table("PhysicalResource")]
    public class PhysicalResourceDataModel
    {
        [Key]
        [Column("Code")]
        [MaxLength(20)]
        public string Code { get; set; } = default!;

        [Required]
        [MaxLength(255)]
        public string Description { get; set; } = default!;

        [Required]
        public int Type { get; set; }

        public int? ContainersPerHour { get; set; }
        public int? ContainersPerTrip { get; set; }
        public double? AvgSpeedPerHour { get; set; }

        [MaxLength(100)]
        public string? AssignedArea { get; set; }

        [Required]
        public int Status { get; set; }

        [Required]
        public int SetupTimeSeconds { get; set; }

        public List<PhysicalResourceRequiredStaffDataModel> RequiredStaff { get; set; } = new();
        public List<PhysicalResourceOperationalWindowDataModel> OperationalWindows { get; set; } = new();

    }
}