namespace Application.DTO.User
{
    public class ActivationValidationResponseDTO
    {
        public bool Valid { get; set; }
        public string? Email { get; set; }
        public bool Activated { get; set; }
        public string? Error { get; set; }
        public List<string> Errors { get; set; } = new List<string>();
    }
}
