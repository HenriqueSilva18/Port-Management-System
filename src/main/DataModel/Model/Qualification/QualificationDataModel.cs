using System.ComponentModel.DataAnnotations;

namespace DataModel.Model.Qualification
{
    // Represents the Qualification entity for database persistence.
    public class QualificationDataModel
    {
        [Key]
        [MaxLength(15)] // AC1
        public string Code { get; set; } // The Identifier.Value is stored here.

        [Required]
        [MaxLength(150)] // AC2
        public string Name { get; set; }
    }
}