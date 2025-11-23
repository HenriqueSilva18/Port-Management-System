using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace DataModel.Model.Visualization
{
    [Table("Texture")]
    public class TextureDataModel
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Required]
        [MaxLength(50)]
        public string ObjectType { get; set; } = string.Empty;

        [MaxLength(100)]
        public string? ObjectId { get; set; }

        [Required]
        [MaxLength(500)]
        public string ColorMap { get; set; } = string.Empty;

        [MaxLength(500)]
        public string? RoughnessMap { get; set; }

        [MaxLength(500)]
        public string? BumpMap { get; set; }

        [MaxLength(500)]
        public string? NormalMap { get; set; }

        public double RepeatU { get; set; } = 1.0;

        public double RepeatV { get; set; } = 1.0;

        [Required]
        [MaxLength(20)]
        public string BaseColor { get; set; } = "#FFFFFF";

        public double? Metalness { get; set; }

        public double? Roughness { get; set; }
    }
}
