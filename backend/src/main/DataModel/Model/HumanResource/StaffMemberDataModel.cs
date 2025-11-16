namespace DataModel.Model.HumanResource
{
    using System.Collections.Generic;
    using System.ComponentModel.DataAnnotations;
    using System.ComponentModel.DataAnnotations.Schema;
    using DataModel.Model.Qualification;

    
    public class StaffMemberDataModel
    {
        [Key]
        [MaxLength(50)]
        public string MecanographicNumber { get; set; }

        [Required]
        [MaxLength(150)]
        public string Name { get; set; }

        [Required]
        [MaxLength(150)]
        public string Email { get; set; }

        [Required]
        [MaxLength(50)]
        public string Phone { get; set; }

        [Required]
        [MaxLength(50)]
        public string CurrentStatus { get; set; }

        // Relação many-to-many
        public ICollection<QualificationDataModel> Qualifications { get; set; } = new List<QualificationDataModel>();

        // Operational Windows
        public List<StaffMemberOperationalWindowDataModel> OperationalWindows { get; set; } = new();
    }
}