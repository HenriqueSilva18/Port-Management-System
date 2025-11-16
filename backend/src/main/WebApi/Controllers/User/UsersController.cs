using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using Application.Services.User;
using Application.DTO.User;
using WebApi.Authorization;

namespace WebApi.Controllers.User
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class UsersController : ControllerBase
    {
        private readonly IUserService _userService;
        private readonly ILogger<UsersController> _logger;

        public UsersController(IUserService userService, ILogger<UsersController> logger)
        {
            _userService = userService;
            _logger = logger;
        }
        
        [HttpGet("me")]
        public async Task<IActionResult> GetMe()
        {
            try
            {
                var keycloakSubjectId = User.FindFirstValue(ClaimTypes.NameIdentifier) 
                                        ?? User.FindFirstValue("sub");
                var email = User.FindFirstValue(ClaimTypes.Email) 
                            ?? User.FindFirstValue("email");

                if (string.IsNullOrEmpty(keycloakSubjectId) || string.IsNullOrEmpty(email))
                {
                    _logger.LogWarning("Missing claims - sub: {Sub}, email: {Email}", keycloakSubjectId, email);
                    return BadRequest(new { error = "Invalid token. Missing 'sub' or 'email' claims." });
                }

                var userDto = await _userService.GetCurrentUserAsync(keycloakSubjectId, email);

                if (userDto == null)
                {
                    return Unauthorized(new { error = "User not registered in the system" });
                }

                return Ok(userDto);
            }
            catch (UnauthorizedAccessException ex)
            {
                return Unauthorized(new { error = ex.Message });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in GetMe endpoint");
                return StatusCode(500, new { error = "Internal server error" });
            }
        }

        [HttpGet]
        [Authorize(Policy = "RequireRole_ADMIN_TESTER")]
        public async Task<IActionResult> GetAllUsers()
        {
            try
            {
                var users = await _userService.GetAllUsersAsync();
                return Ok(users);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving all users");
                return StatusCode(500, new { error = "Internal server error" });
            }
        }
        
        [HttpGet("{id}")]
        [Authorize(Policy = "RequireRole_ADMIN_TESTER")]
        public async Task<IActionResult> GetUserById(Guid id)
        {
            try
            {
                var user = await _userService.GetUserByIdAsync(id);

                if (user == null)
                {
                    return NotFound(new { error = "User not found" });
                }

                return Ok(user);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving user {UserId}", id);
                return StatusCode(500, new { error = "Internal server error" });
            }
        }
        
        [HttpPut("{id}")]
        [Authorize(Policy = "RequireRole_ADMIN_TESTER")]
        public async Task<IActionResult> UpdateUser(Guid id, [FromBody] UpdateUserDTO updateDto)
        {
            var errors = new List<string>();
            try
            {
                var updatedUser = await _userService.UpdateUserAsync(id, updateDto, errors);

                if (errors.Count > 0)
                {
                    return BadRequest(new { errors });
                }

                if (updatedUser == null)
                {
                    return NotFound(new { error = "User not found" });
                }

                return Ok(updatedUser);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating user {UserId}", id);
                return StatusCode(500, new { error = "Internal server error" });
            }
        }
        
        [HttpPatch("{id}/activate")]
        [Authorize(Policy = "RequireRole_ADMIN_TESTER")]
        public async Task<IActionResult> ActivateUser(Guid id)
        {
            var errors = new List<string>();
            try
            {
                var user = await _userService.ActivateUserAsync(id, errors);

                if (errors.Count > 0)
                {
                    return BadRequest(new { errors });
                }

                if (user == null)
                {
                    return NotFound(new { error = "User not found" });
                }

                return Ok(user);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error activating user {UserId}", id);
                return StatusCode(500, new { error = "Internal server error" });
            }
        }
        
        [HttpPatch("{id}/deactivate")]
        [Authorize(Policy = "RequireRole_ADMIN_TESTER")]
        public async Task<IActionResult> DeactivateUser(Guid id)
        {
            var errors = new List<string>();
            try
            {
                // Get current user ID
                var currentUserId = await GetCurrentUserIdAsync();
                if (currentUserId == Guid.Empty)
                {
                    return Unauthorized(new { error = "Unable to identify current user" });
                }

                var user = await _userService.DeactivateUserAsync(id, currentUserId, errors);

                if (errors.Count > 0)
                {
                    return BadRequest(new { errors });
                }

                if (user == null)
                {
                    return NotFound(new { error = "User not found" });
                }

                return Ok(user);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deactivating user {UserId}", id);
                return StatusCode(500, new { error = "Internal server error" });
            }
        }
        
        [HttpDelete("{id}")]
        [Authorize(Policy = "RequireRole_ADMIN")]
        public async Task<IActionResult> DeleteUser(Guid id)
        {
            var errors = new List<string>();
            try
            {
                // Get current user ID
                var currentUserId = await GetCurrentUserIdAsync();
                if (currentUserId == Guid.Empty)
                {
                    return Unauthorized(new { error = "Unable to identify current user" });
                }

                var success = await _userService.DeleteUserAsync(id, currentUserId, errors);

                if (errors.Count > 0)
                {
                    return BadRequest(new { errors });
                }

                if (!success)
                {
                    return NotFound(new { error = "User not found" });
                }

                return NoContent();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting user {UserId}", id);
                return StatusCode(500, new { error = "Internal server error" });
            }
        }

        [HttpGet("search")]
        [Authorize(Policy = "RequireRole_ADMIN_TESTER")]
        public async Task<IActionResult> SearchUsers(
            [FromQuery] string? name,
            [FromQuery] string? email,
            [FromQuery] string? role,
            [FromQuery] string? status)
        {
            try
            {
                var users = await _userService.SearchUsersAsync(name, email, role, status);
                return Ok(users);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error searching users");
                return StatusCode(500, new { error = "Internal server error" });
            }
        }
        
        // Create a new user and send activation email
        [HttpPost]
        [Authorize(Policy = "RequireRole_ADMIN")]
        public async Task<IActionResult> CreateUser([FromBody] CreateUserDTO createDto)
        {
            var errors = new List<string>();
            try
            {
                var newUser = await _userService.CreateUserAsync(createDto, errors);

                if (errors.Count > 0)
                {
                    return BadRequest(new { errors });
                }

                if (newUser == null)
                {
                    return BadRequest(new { error = "Failed to create user" });
                }

                return CreatedAtAction(nameof(GetUserById), new { id = newUser.Id }, newUser);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating user");
                return StatusCode(500, new { error = "Internal server error" });
            }
        }


        // Validate and activate user with token
        [HttpPost("validate-activation-token")]
        [AllowAnonymous]
        public async Task<IActionResult> ValidateActivationToken([FromBody] ActivateUserRequestDTO activateDto)
        {
            var errors = new List<string>();
            try
            {
                // Validate token format
                if (string.IsNullOrWhiteSpace(activateDto.Token))
                {
                    return BadRequest(new ActivationValidationResponseDTO 
                    { 
                        Valid = false, 
                        Error = "Activation token is required",
                        Errors = new List<string> { "Token cannot be empty" }
                    });
                }

                var user = await _userService.GetUserByActivationTokenAsync(activateDto.Token);

                if (user == null)
                {
                    return BadRequest(new ActivationValidationResponseDTO 
                    { 
                        Valid = false, 
                        Error = "Invalid or expired activation token",
                        Errors = new List<string> { "Token not found or has expired" }
                    });
                }

                // Activate the user immediately (no authentication required)
                var activatedUser = await _userService.ActivateUserWithTokenPublicAsync(activateDto.Token, errors);

                if (errors.Count > 0)
                {
                    return BadRequest(new ActivationValidationResponseDTO 
                    { 
                        Valid = false, 
                        Error = errors.FirstOrDefault() ?? "Activation failed",
                        Errors = errors
                    });
                }

                if (activatedUser == null)
                {
                    return BadRequest(new ActivationValidationResponseDTO 
                    { 
                        Valid = false, 
                        Error = "Failed to activate user",
                        Errors = new List<string> { "User activation process failed" }
                    });
                }

                return Ok(new ActivationValidationResponseDTO 
                { 
                    Valid = true, 
                    Email = user.Email, 
                    Activated = true 
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error validating activation token");
                return StatusCode(500, new ActivationValidationResponseDTO 
                { 
                    Valid = false, 
                    Error = "Internal server error",
                    Errors = new List<string> { "An unexpected error occurred during validation" }
                });
            }
        }
        
        /// Confirm activation completion (Requires authentication)
        [HttpPost("activate-with-token")]
        public async Task<IActionResult> ActivateUserWithToken([FromBody] ActivateUserRequestDTO activateDto)
        {
            try
            {
                // Get authenticated user's email
                var authenticatedEmail = User.FindFirstValue(ClaimTypes.Email) 
                                        ?? User.FindFirstValue("email");

                if (string.IsNullOrEmpty(authenticatedEmail))
                {
                    _logger.LogWarning("Activation confirmation attempt without email claim");
                    return BadRequest(new { error = "Unable to verify authenticated user email" });
                }

                // Just return success - activation already happened at public endpoint
                _logger.LogInformation("User {Email} confirmed activation completion", authenticatedEmail);
                
                return Ok(new { message = "Activation already completed", alreadyActivated = true });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error confirming activation");
                return StatusCode(500, new { error = "Internal server error" });
            }
        }
        
        // Resend activation email to a user
        [HttpPost("resend-activation")]
        [Authorize(Policy = "RequireRole_ADMIN")]
        public async Task<IActionResult> ResendActivationEmail([FromBody] ResendActivationRequestDTO request)
        {
            var errors = new List<string>();

            try
            {
                var success = await _userService.ResendActivationEmailAsync(request.Email, errors);

                if (!success)
                {
                    return BadRequest(new { errors });
                }

                return Ok(new { message = "Activation email sent successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error resending activation email");
                return StatusCode(500, new { error = "Internal server error" });
            }
        }

        private async Task<Guid> GetCurrentUserIdAsync()
        {
            try
            {
                var keycloakSubjectId = User.FindFirstValue(ClaimTypes.NameIdentifier) 
                                       ?? User.FindFirstValue("sub");

                if (string.IsNullOrEmpty(keycloakSubjectId))
                {
                    return Guid.Empty;
                }

                var userDto = await _userService.GetCurrentUserAsync(
                    keycloakSubjectId, 
                    User.FindFirstValue(ClaimTypes.Email) ?? User.FindFirstValue("email") ?? ""
                );

                return userDto != null && Guid.TryParse(userDto.Id, out var userId) 
                    ? userId 
                    : Guid.Empty;
            }
            catch
            {
                return Guid.Empty;
            }
        }
    }
}