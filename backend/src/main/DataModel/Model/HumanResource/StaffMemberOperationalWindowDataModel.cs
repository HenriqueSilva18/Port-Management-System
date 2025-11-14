using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace DataModel.Model.HumanResource
{
    [Table("StaffMemberOperationalWindow")]
    public class StaffMemberOperationalWindowDataModel
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [MaxLength(50)]
        public string StaffMecanographicNumber { get; set; } = default!;

        [Required]
        public int DayOfWeek { get; set; } 
        [Required]
        public int StartMinutes { get; set; } 
        [Required]
        public int EndMinutes { get; set; }

        [ForeignKey(nameof(StaffMecanographicNumber))]
        public StaffMemberDataModel StaffMember { get; set; } = default!;
    }
}

