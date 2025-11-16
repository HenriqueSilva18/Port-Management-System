using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using DataModel.Repository;
using Microsoft.EntityFrameworkCore;

namespace WebApi.Authorization
{
    /// <summary>
    /// Authorization handler that checks user roles from database
    /// </summary>
    public class RoleAuthorizationHandler : AuthorizationHandler<RoleRequirement>
    {
        private readonly IServiceProvider _serviceProvider;
        private readonly ILogger<RoleAuthorizationHandler> _logger;

        public RoleAuthorizationHandler(
            IServiceProvider serviceProvider,
            ILogger<RoleAuthorizationHandler> logger)
        {
            _serviceProvider = serviceProvider;
            _logger = logger;
        }

        protected override async Task HandleRequirementAsync(
            AuthorizationHandlerContext context,
            RoleRequirement requirement)
        {
            _logger.LogInformation("RoleAuthorizationHandler called. Required roles: {Roles}", 
                string.Join(", ", requirement.AllowedRoles));

            // Log all claims for debugging
            var claims = context.User.Claims.Select(c => $"{c.Type}={c.Value}");
            _logger.LogInformation("User claims: {Claims}", string.Join("; ", claims));

            // Get Keycloak subject ID from claims
            var keycloakSubjectId = context.User.FindFirstValue(ClaimTypes.NameIdentifier)
                                   ?? context.User.FindFirstValue("sub");

            if (string.IsNullOrEmpty(keycloakSubjectId))
            {
                _logger.LogWarning("No Keycloak subject ID found in claims");
                context.Fail();
                return;
            }

            _logger.LogInformation("Found Keycloak subject ID: {KeycloakId}", keycloakSubjectId);

            // Create a scope to get the DbContext
            using var scope = _serviceProvider.CreateScope();
            var dbContext = scope.ServiceProvider.GetRequiredService<PiraeusPortContext>();

            // Get user from database
            var user = await dbContext.ApplicationUsers
                .FirstOrDefaultAsync(u => u.KeycloakSubjectId == keycloakSubjectId);

            if (user == null)
            {
                _logger.LogWarning("User with Keycloak ID {KeycloakId} not found in database", keycloakSubjectId);
                context.Fail();
                return;
            }

            // Check if user's role is in the allowed roles
            var userRole = user.Role.ToString();
            if (requirement.AllowedRoles.Contains(userRole))
            {
                _logger.LogInformation("User {Email} with role {Role} authorized", user.Email, userRole);
                context.Succeed(requirement);
            }
            else
            {
                _logger.LogWarning("User {Email} with role {Role} not authorized. Required: {RequiredRoles}", 
                    user.Email, userRole, string.Join(", ", requirement.AllowedRoles));
                context.Fail();
            }
        }
    }
}
