using Application.DTO.User;
using DataModel.Model.User;

namespace Application.Services.User;

public interface IUserService
{
    // Get all users in the system
    Task<IEnumerable<UserDTO>> GetAllUsersAsync();

    // Get user by ID
    Task<UserDTO?> GetUserByIdAsync(Guid id);

    // Get current user by Keycloak subject ID
    Task<UserDTO?> GetCurrentUserAsync(string keycloakSubjectId, string email);

    // Update user information
    Task<UserDTO?> UpdateUserAsync(Guid id, UpdateUserDTO dto, List<string> errors);

    // Activate a user
    Task<UserDTO?> ActivateUserAsync(Guid id, List<string> errors);

    // Deactivate a user
    Task<UserDTO?> DeactivateUserAsync(Guid id, Guid currentUserId, List<string> errors);

    // Delete a user
    Task<bool> DeleteUserAsync(Guid id, Guid currentUserId, List<string> errors);

    // Search users by criteria
    Task<IEnumerable<UserDTO>> SearchUsersAsync(string? name, string? email, string? role, string? status);

    // Create a new user and send activation email
    Task<UserDTO?> CreateUserAsync(CreateUserDTO dto, List<string> errors);

    // Activate user account with activation token
    Task<UserDTO?> ActivateUserWithTokenAsync(string token, string authenticatedEmail, List<string> errors);

    // Get user by activation token (for validation)
    Task<UserDTO?> GetUserByActivationTokenAsync(string token);

    // Activate user account with activation token
    Task<UserDTO?> ActivateUserWithTokenPublicAsync(string token, List<string> errors);

    // Update user activation status with audit logging
    Task<UserDTO?> UpdateActivationStatusAsync(Guid userId, UserStatus newStatus, string reason, List<string> errors);

    // Resend activation email to a user
    Task<bool> ResendActivationEmailAsync(string email, List<string> errors);
}
