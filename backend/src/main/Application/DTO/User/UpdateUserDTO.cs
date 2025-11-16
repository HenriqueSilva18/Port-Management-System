namespace Application.DTO.User
{
    /// <summary>
    /// DTO for updating user information
    /// </summary>
    public class UpdateUserDTO
    {
        public string? Name { get; set; }
        public string? Email { get; set; }
        public string? Role { get; set; }
        public string? Status { get; set; }
    }
}
