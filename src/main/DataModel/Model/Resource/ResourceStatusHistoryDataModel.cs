using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace DataModel.Model.Resource
{
    [Table("ResourceStatusHistory")]
    public class ResourceStatusHistoryDataModel
    {
        [Key]
        [Column("Id")]
        [MaxLength(10)]
        public string Id { get; set; } = default!;

        [Required]
        [MaxLength(20)]
        public string ResourceCode { get; set; } = default!;

        [Required]
        public int PreviousStatus { get; set; }

        [Required]
        public int NewStatus { get; set; }

        [MaxLength(500)]
        public string? Reason { get; set; }

        [Required]
        public DateTime ChangedAt { get; set; }
    }
}