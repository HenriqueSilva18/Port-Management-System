using System.ComponentModel.DataAnnotations;

namespace DataModel.Model.User
{
    public class ApplicationUser
    {
        [Key]
        public Guid Id { get; set; }

        [Required]
        [EmailAddress]
        public string Email { get; set; } = string.Empty;

        [Required]
        public string KeycloakSubjectId { get; set; } = string.Empty; 

        [Required]
        public UserRole Role { get; set; }

        [Required]
        public UserStatus Status { get; set; } = UserStatus.PENDING_ACTIVATION; 

        public string? Name { get; set; }

        public string? ActivationToken { get; set; }

        public DateTime? ActivationTokenExpiry { get; set; }

        [MaxLength(30)]
        public string? CitizenId { get; set; }
    }
}