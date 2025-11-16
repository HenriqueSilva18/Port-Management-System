using DataModel.Model.User;
namespace Application.DTO.User;

public class UserDTO {
    public string Id { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Name { get; set; }
    public string Role { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;

    public static UserDTO ToDTO(ApplicationUser user)
    {
        return new UserDTO
        {
            Id = user.Id.ToString(),
            Email = user.Email,
            Name = user.Name,
            Role = user.Role.ToString(),
            Status = user.Status.ToString()
        };
    }

    //Helper method that converts list of entities to DTOs
    public static IEnumerable<UserDTO> ToDTO(IEnumerable<ApplicationUser> users)
    {
        return users.Select(ToDTO);
    }
}
