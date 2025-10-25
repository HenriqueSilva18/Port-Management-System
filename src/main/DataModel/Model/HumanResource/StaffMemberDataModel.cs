namespace DataModel.Model.HumanResource
{
    using System.Collections.Generic;
    using System.ComponentModel.DataAnnotations;
    using System.ComponentModel.DataAnnotations.Schema;
    using DataModel.Model.Qualification; // <--- CORREÇÃO: Adicionar esta linha

    // Representa a entidade StaffMember para persistência no banco de dados.
    public class StaffMemberDataModel
    {
        [Key]
        [MaxLength(50)] 
        public string MecanographicNumber { get; set; }

        [Required]
        [MaxLength(150)]
        public string Name  { get; set; }
        
        [Required]
        [MaxLength(150)]
        public string Email { get; set; }
        
        [Required]
        [MaxLength(50)] 
        public string Phone { get; set; }
        
        [Required]
        [MaxLength(50)] 
        public string CurrentStatus { get; set; } 

        // Agora o tipo QualificationDataModel é resolvido corretamente.
        public ICollection<QualificationDataModel> Qualifications { get; set; } = new List<QualificationDataModel>();
    }
}