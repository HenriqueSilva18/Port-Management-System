using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using DataModel.Model.HumanResource; // Necessário para referenciar StaffMemberDataModel

namespace DataModel.Model.Qualification
{
    // Represents the Qualification entity for database persistence.
    public class QualificationDataModel
    {
        [Key]
        [MaxLength(15)] // AC1
        public string Code { get; set; }

        [Required]
        [MaxLength(150)] // AC2
        public string Name { get; set; }
        
        // CORREÇÃO ESSENCIAL: Adicionar a propriedade de navegação inversa
        public ICollection<StaffMemberDataModel> StaffMembers { get; set; } = new List<StaffMemberDataModel>();
    }
}