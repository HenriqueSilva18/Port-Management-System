using Application.DTO.User;
using Application.Services.Email;
using DataModel.Model.User;
using DataModel.Repository;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using System.Security.Cryptography;

namespace Application.Services.User
{
    // Service implementation for user management operations
    public class UserService : IUserService
    {
        private readonly PiraeusPortContext _context;
        private readonly ILogger<UserService> _logger;
        private readonly IEmailService _emailService;

        public UserService(
            PiraeusPortContext context, 
            ILogger<UserService> logger,
            IEmailService emailService)
        {
            _context = context;
            _logger = logger;
            _emailService = emailService;
        }

        public async Task<IEnumerable<UserDTO>> GetAllUsersAsync()
        {
            try
            {
                var users = await _context.ApplicationUsers.ToListAsync();
                _logger.LogInformation("Retrieved {Count} users", users.Count);
                return UserDTO.ToDTO(users);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving all users");
                throw;
            }
        }

        public async Task<UserDTO?> GetUserByIdAsync(Guid id)
        {
            try
            {
                var user = await _context.ApplicationUsers.FindAsync(id);
                
                if (user == null)
                {
                    _logger.LogWarning("User with ID {UserId} not found", id);
                    return null;
                }

                return UserDTO.ToDTO(user);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving user {UserId}", id);
                throw;
            }
        }

        public async Task<UserDTO?> GetCurrentUserAsync(string keycloakSubjectId, string email)
        {
            try
            {
                // Try to find by Keycloak subject ID first
                var user = await _context.ApplicationUsers
                    .FirstOrDefaultAsync(u => u.KeycloakSubjectId == keycloakSubjectId);

                // If not found, try by email and update Keycloak ID
                if (user == null)
                {
                    user = await _context.ApplicationUsers
                        .FirstOrDefaultAsync(u => u.Email == email && string.IsNullOrEmpty(u.KeycloakSubjectId));

                    if (user != null)
                    {
                        user.KeycloakSubjectId = keycloakSubjectId;
                        await _context.SaveChangesAsync();
                        _logger.LogInformation("Updated Keycloak subject ID for user {UserId}", user.Id);
                    }
                }

                if (user == null)
                {
                    _logger.LogWarning("User not found with Keycloak ID {KeycloakId} or email {Email}", 
                        keycloakSubjectId, email);
                    return null;
                }

                if (user.Status != UserStatus.ACTIVE)
                {
                    _logger.LogWarning("User {UserId} is not active (Status: {Status})", user.Id, user.Status);
                    throw new UnauthorizedAccessException($"User account is {user.Status}");
                }

                return UserDTO.ToDTO(user);
            }
            catch (UnauthorizedAccessException)
            {
                throw;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving current user");
                throw;
            }
        }

        public async Task<UserDTO?> UpdateUserAsync(Guid id, UpdateUserDTO dto, List<string> errors)
        {
            try
            {
                var user = await _context.ApplicationUsers.FindAsync(id);

                if (user == null)
                {
                    errors.Add("User not found");
                    return null;
                }

                // Update name if provided
                if (!string.IsNullOrWhiteSpace(dto.Name))
                {
                    user.Name = dto.Name;
                }

                // Update email if provided
                if (!string.IsNullOrWhiteSpace(dto.Email))
                {
                    // Check if email is already in use
                    var emailExists = await _context.ApplicationUsers
                        .AnyAsync(u => u.Email == dto.Email && u.Id != id);

                    if (emailExists)
                    {
                        errors.Add("Email already exists");
                        return null;
                    }

                    user.Email = dto.Email;
                }

                // Update role if provided
                if (!string.IsNullOrWhiteSpace(dto.Role))
                {
                    if (Enum.TryParse<UserRole>(dto.Role, true, out var newRole))
                    {
                        user.Role = newRole;
                        _logger.LogInformation("Updated user {UserId} role to {Role}", id, newRole);
                    }
                    else
                    {
                        errors.Add($"Invalid role: {dto.Role}");
                        return null;
                    }
                }

                // Update status if provided
                if (!string.IsNullOrWhiteSpace(dto.Status))
                {
                    if (Enum.TryParse<UserStatus>(dto.Status, true, out var newStatus))
                    {
                        user.Status = newStatus;
                        _logger.LogInformation("Updated user {UserId} status to {Status}", id, newStatus);
                    }
                    else
                    {
                        errors.Add($"Invalid status: {dto.Status}");
                        return null;
                    }
                }

                await _context.SaveChangesAsync();
                _logger.LogInformation("Successfully updated user {UserId}", id);

                return UserDTO.ToDTO(user);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating user {UserId}", id);
                errors.Add("An error occurred while updating the user");
                return null;
            }
        }

        public async Task<UserDTO?> ActivateUserAsync(Guid id, List<string> errors)
        {
            try
            {
                var user = await _context.ApplicationUsers.FindAsync(id);

                if (user == null)
                {
                    errors.Add("User not found");
                    return null;
                }

                if (user.Status == UserStatus.ACTIVE)
                {
                    errors.Add("User is already active");
                    return null;
                }

                user.Status = UserStatus.ACTIVE;
                await _context.SaveChangesAsync();

                _logger.LogInformation("Activated user {UserId}", id);
                return UserDTO.ToDTO(user);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error activating user {UserId}", id);
                errors.Add("An error occurred while activating the user");
                return null;
            }
        }

        public async Task<UserDTO?> DeactivateUserAsync(Guid id, Guid currentUserId, List<string> errors)
        {
            try
            {
                // Prevent self-deactivation
                if (id == currentUserId)
                {
                    errors.Add("Cannot deactivate your own account");
                    return null;
                }

                var user = await _context.ApplicationUsers.FindAsync(id);

                if (user == null)
                {
                    errors.Add("User not found");
                    return null;
                }

                if (user.Status == UserStatus.DEACTIVATED)
                {
                    errors.Add("User is already deactivated");
                    return null;
                }

                user.Status = UserStatus.DEACTIVATED;
                await _context.SaveChangesAsync();

                _logger.LogInformation("Deactivated user {UserId}", id);
                return UserDTO.ToDTO(user);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deactivating user {UserId}", id);
                errors.Add("An error occurred while deactivating the user");
                return null;
            }
        }

        public async Task<bool> DeleteUserAsync(Guid id, Guid currentUserId, List<string> errors)
        {
            try
            {
                // Prevent self-deletion
                if (id == currentUserId)
                {
                    errors.Add("Cannot delete your own account");
                    return false;
                }

                var user = await _context.ApplicationUsers.FindAsync(id);

                if (user == null)
                {
                    errors.Add("User not found");
                    return false;
                }

                // Hard delete - completely remove from database
                _context.ApplicationUsers.Remove(user);
                await _context.SaveChangesAsync();

                _logger.LogInformation("Permanently deleted user {UserId} ({Email})", id, user.Email);
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting user {UserId}", id);
                errors.Add("An error occurred while deleting the user");
                return false;
            }
        }

        public async Task<IEnumerable<UserDTO>> SearchUsersAsync(
            string? name, 
            string? email, 
            string? role, 
            string? status)
        {
            try
            {
                var query = _context.ApplicationUsers.AsQueryable();

                // Filter by name (case-insensitive partial match)
                if (!string.IsNullOrWhiteSpace(name))
                {
                    query = query.Where(u => u.Name != null && u.Name.ToLower().Contains(name.ToLower()));
                }

                // Filter by email (case-insensitive partial match)
                if (!string.IsNullOrWhiteSpace(email))
                {
                    query = query.Where(u => u.Email.ToLower().Contains(email.ToLower()));
                }

                // Filter by role (exact match)
                if (!string.IsNullOrWhiteSpace(role))
                {
                    if (Enum.TryParse<UserRole>(role, true, out var userRole))
                    {
                        query = query.Where(u => u.Role == userRole);
                    }
                }

                // Filter by status (exact match)
                if (!string.IsNullOrWhiteSpace(status))
                {
                    if (Enum.TryParse<UserStatus>(status, true, out var userStatus))
                    {
                        query = query.Where(u => u.Status == userStatus);
                    }
                }

                var users = await query.ToListAsync();
                _logger.LogInformation("Search returned {Count} users", users.Count);

                return UserDTO.ToDTO(users);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error searching users");
                throw;
            }
        }

        public async Task<UserDTO?> CreateUserAsync(CreateUserDTO dto, List<string> errors)
        {
            try
            {
                // Check if email already exists
                var existingUser = await _context.ApplicationUsers
                    .FirstOrDefaultAsync(u => u.Email == dto.Email);

                if (existingUser != null)
                {
                    errors.Add("User with this email already exists");
                    return null;
                }

                // Validate role
                if (!Enum.TryParse<UserRole>(dto.Role, true, out var userRole))
                {
                    errors.Add($"Invalid role: {dto.Role}");
                    return null;
                }

                // Generate activation token
                var activationToken = GenerateActivationToken();

                // Create new user
                var newUser = new ApplicationUser
                {
                    Id = Guid.NewGuid(),
                    Email = dto.Email,
                    Name = dto.Name,
                    Role = userRole,
                    Status = UserStatus.DEACTIVATED,
                    KeycloakSubjectId = string.Empty, // Will be set on first login
                    ActivationToken = activationToken,
                    ActivationTokenExpiry = DateTime.UtcNow.AddHours(24)
                };

                _context.ApplicationUsers.Add(newUser);
                await _context.SaveChangesAsync();

                _logger.LogInformation("Created new user {UserId} with email {Email}", newUser.Id, newUser.Email);

                // Send activation email
                try
                {
                    await _emailService.SendActivationEmailAsync(newUser.Email, newUser.Name ?? "User", activationToken);
                    _logger.LogInformation("Activation email sent to {Email}", newUser.Email);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed to send activation email to {Email}", newUser.Email);
                    errors.Add("User created but failed to send activation email. Please contact administrator.");
                }

                return UserDTO.ToDTO(newUser);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating user");
                errors.Add("An error occurred while creating the user");
                return null;
            }
        }

        public async Task<UserDTO?> ActivateUserWithTokenAsync(string token, string authenticatedEmail, List<string> errors)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(token))
                {
                    errors.Add("Activation token is required");
                    return null;
                }

                if (string.IsNullOrWhiteSpace(authenticatedEmail))
                {
                    errors.Add("Authenticated user email is required");
                    return null;
                }

                var user = await _context.ApplicationUsers
                    .FirstOrDefaultAsync(u => u.ActivationToken == token);

                if (user == null)
                {
                    _logger.LogWarning("Activation attempt with invalid token by authenticated user {AuthEmail}", authenticatedEmail);
                    errors.Add("Invalid activation token");
                    return null;
                }

                if (user.ActivationTokenExpiry == null || user.ActivationTokenExpiry < DateTime.UtcNow)
                {
                    _logger.LogWarning("Activation attempt with expired token for user {UserId} by authenticated user {AuthEmail}", 
                        user.Id, authenticatedEmail);
                    errors.Add("Activation token has expired");
                    return null;
                }

                if (user.Status == UserStatus.ACTIVE)
                {
                    _logger.LogWarning("Activation attempt for already active user {UserId} by authenticated user {AuthEmail}", 
                        user.Id, authenticatedEmail);
                    errors.Add("User account is already active");
                    return null;
                }

                // Enhanced identity matching validation
                if (!ValidateUserIdentityMatch(user, authenticatedEmail))
                {
                    _logger.LogWarning("Identity mismatch during activation: token belongs to {UserEmail} but authenticated as {AuthEmail}", 
                        user.Email, authenticatedEmail);
                    errors.Add("The authenticated user does not match the activation link recipient");
                    return null;
                }

                // Activate user with identity verification
                _logger.LogInformation("Activating user {UserId} ({Email}) with verified identity match, changing status from {OldStatus} to ACTIVE", 
                    user.Id, user.Email, user.Status);
                
                user.Status = UserStatus.ACTIVE;
                user.ActivationToken = null;
                user.ActivationTokenExpiry = null;

                await _context.SaveChangesAsync();

                _logger.LogInformation("User {UserId} ({Email}) activated successfully with identity verification, status is now {Status}", 
                    user.Id, user.Email, user.Status);

                return UserDTO.ToDTO(user);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error activating user with token for authenticated user {AuthEmail}", authenticatedEmail);
                errors.Add("An error occurred while activating the user");
                return null;
            }
        }

        private bool ValidateUserIdentityMatch(ApplicationUser user, string authenticatedEmail)
        {
            // Primary email match (case-insensitive)
            if (user.Email.Equals(authenticatedEmail, StringComparison.OrdinalIgnoreCase))
            {
                return true;
            }

            // Log the mismatch for security monitoring
            _logger.LogWarning("User identity validation failed: expected {UserEmail}, got {AuthEmail}", 
                user.Email, authenticatedEmail);
            
            return false;
        }

        public async Task<UserDTO?> GetUserByActivationTokenAsync(string token)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(token))
                {
                    _logger.LogWarning("Activation token validation attempted with empty token");
                    return null;
                }

                var user = await _context.ApplicationUsers
                    .FirstOrDefaultAsync(u => u.ActivationToken == token);

                if (user == null)
                {
                    _logger.LogWarning("Activation token not found: {Token}", token.Substring(0, Math.Min(8, token.Length)) + "...");
                    return null;
                }

                // Check if token is expired
                if (user.ActivationTokenExpiry == null || user.ActivationTokenExpiry < DateTime.UtcNow)
                {
                    _logger.LogWarning("Expired activation token for user {UserId} ({Email}). Token expired at {ExpiryTime}", 
                        user.Id, user.Email, user.ActivationTokenExpiry);
                    return null;
                }

                // Check if already active
                if (user.Status == UserStatus.ACTIVE)
                {
                    _logger.LogWarning("Activation token used for already active user {UserId} ({Email})", user.Id, user.Email);
                    return null;
                }

                _logger.LogInformation("Valid activation token found for user {UserId} ({Email})", user.Id, user.Email);
                return UserDTO.ToDTO(user);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting user by activation token");
                return null;
            }
        }

        public async Task<UserDTO?> ActivateUserWithTokenPublicAsync(string token, List<string> errors)
        {
            try
            {
                var user = await _context.ApplicationUsers
                    .FirstOrDefaultAsync(u => u.ActivationToken == token);

                if (user == null)
                {
                    errors.Add("Invalid activation token");
                    return null;
                }

                if (user.ActivationTokenExpiry == null || user.ActivationTokenExpiry < DateTime.UtcNow)
                {
                    errors.Add("Activation token has expired");
                    return null;
                }

                if (user.Status == UserStatus.ACTIVE)
                {
                    errors.Add("User account is already active");
                    return null;
                }

                // Validate role-based access permissions
                if (!IsValidRoleForActivation(user.Role))
                {
                    _logger.LogWarning("Activation attempt for user {UserId} with invalid role {Role}", user.Id, user.Role);
                    errors.Add("User role is not valid for activation");
                    return null;
                }

                // Activate user with role-based access control
                _logger.LogInformation("Activating user {UserId} ({Email}) with role {Role} via public endpoint, changing status from {OldStatus} to ACTIVE", 
                    user.Id, user.Email, user.Role, user.Status);
                
                user.Status = UserStatus.ACTIVE;
                user.ActivationToken = null;
                user.ActivationTokenExpiry = null;

                await _context.SaveChangesAsync();

                _logger.LogInformation("User {UserId} ({Email}) with role {Role} activated successfully via public endpoint, status is now {Status}", 
                    user.Id, user.Email, user.Role, user.Status);

                return UserDTO.ToDTO(user);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error activating user with token (public)");
                errors.Add("An error occurred while activating the user");
                return null;
            }
        }

        private bool IsValidRoleForActivation(UserRole role)
        {
            // All defined roles are valid for activation
            return Enum.IsDefined(typeof(UserRole), role);
        }

        private string GenerateActivationToken()
        {
            var randomBytes = new byte[32];
            using (var rng = RandomNumberGenerator.Create())
            {
                rng.GetBytes(randomBytes);
            }
            return Convert.ToBase64String(randomBytes)
                .Replace("+", "-")
                .Replace("/", "_")
                .Replace("=", "");
        }

        public async Task<UserDTO?> UpdateActivationStatusAsync(Guid userId, UserStatus newStatus, string reason, List<string> errors)
        {
            try
            {
                var user = await _context.ApplicationUsers.FindAsync(userId);

                if (user == null)
                {
                    errors.Add("User not found");
                    return null;
                }

                var oldStatus = user.Status;

                // Validate status transition
                if (!IsValidStatusTransition(oldStatus, newStatus))
                {
                    errors.Add($"Invalid status transition from {oldStatus} to {newStatus}");
                    return null;
                }

                // Update status with audit logging
                user.Status = newStatus;

                // Clear activation token if activating
                if (newStatus == UserStatus.ACTIVE)
                {
                    user.ActivationToken = null;
                    user.ActivationTokenExpiry = null;
                }

                await _context.SaveChangesAsync();

                _logger.LogInformation("User {UserId} ({Email}) status updated from {OldStatus} to {NewStatus}. Reason: {Reason}", 
                    user.Id, user.Email, oldStatus, newStatus, reason);

                return UserDTO.ToDTO(user);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating activation status for user {UserId}", userId);
                errors.Add("An error occurred while updating user status");
                return null;
            }
        }

        private bool IsValidStatusTransition(UserStatus currentStatus, UserStatus newStatus)
        {
            // Define valid status transitions
            return (currentStatus, newStatus) switch
            {
                (UserStatus.PENDING_ACTIVATION, UserStatus.ACTIVE) => true,
                (UserStatus.DEACTIVATED, UserStatus.ACTIVE) => true,
                (UserStatus.ACTIVE, UserStatus.DEACTIVATED) => true,
                (UserStatus.PENDING_ACTIVATION, UserStatus.DEACTIVATED) => true,
                _ when currentStatus == newStatus => false, // No change
                _ => false // Invalid transition
            };
        }

        public async Task<bool> ResendActivationEmailAsync(string email, List<string> errors)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(email))
                {
                    errors.Add("Email is required");
                    return false;
                }

                var user = await _context.ApplicationUsers
                    .FirstOrDefaultAsync(u => u.Email == email);

                if (user == null)
                {
                    errors.Add("User not found");
                    return false;
                }

                if (user.Status == UserStatus.ACTIVE)
                {
                    errors.Add("User is already active");
                    return false;
                }

                // Generate new activation token
                var activationToken = GenerateActivationToken();
                user.ActivationToken = activationToken;
                user.ActivationTokenExpiry = DateTime.UtcNow.AddHours(24);

                await _context.SaveChangesAsync();

                _logger.LogInformation("Generated new activation token for user {UserId} ({Email})", user.Id, user.Email);

                // Send activation email
                try
                {
                    await _emailService.SendActivationEmailAsync(user.Email, user.Name ?? "User", activationToken);
                    _logger.LogInformation("Resent activation email to {Email}", user.Email);
                    return true;
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Failed to resend activation email to {Email}", user.Email);
                    errors.Add("Failed to send activation email. Please try again later.");
                    return false;
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error resending activation email to {Email}", email);
                errors.Add("An error occurred while resending activation email");
                return false;
            }
        }
    }
}
