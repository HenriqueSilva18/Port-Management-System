using System.ComponentModel.DataAnnotations;

namespace Application.DTO.User
{
    public class ActivateUserRequestDTO
    {
        [Required]
        public string Token { get; set; } = string.Empty;
    }
}
