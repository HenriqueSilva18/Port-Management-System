using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using DataModel.Model.HumanResource; // para navegação inversa

namespace DataModel.Model.Qualification
{
    // Entidade persistida de Qualification
    public class QualificationDataModel
    {
        [Key]
        [MaxLength(15)]
        public string Code { get; set; }

        [Required]
        [MaxLength(150)]
        public string Name { get; set; }

        // Relação inversa many-to-many
        public ICollection<StaffMemberDataModel> StaffMembers { get; set; } = new List<StaffMemberDataModel>();
    }
}