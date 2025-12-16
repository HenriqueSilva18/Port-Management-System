using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using Application.Services.PrivacyPolicy;
using Application.DTO.PrivacyPolicy;
using WebApi.Authorization;

namespace WebApi.Controllers.PrivacyPolicy
{
    [ApiController]
    [Route("api/[controller]")]
    public class PrivacyPolicyController : ControllerBase
    {
        private readonly IPrivacyPolicyService _policyService;
        private readonly ILogger<PrivacyPolicyController> _logger;

        public PrivacyPolicyController(
            IPrivacyPolicyService policyService,
            ILogger<PrivacyPolicyController> logger)
        {
            _policyService = policyService;
            _logger = logger;
        }

        /// <summary>
        /// Get the currently active privacy policy (Public - no auth required)
        /// </summary>
        [HttpGet("current")]
        [AllowAnonymous]
        public async Task<IActionResult> GetCurrentPolicy()
        {
            try
            {
                var policy = await _policyService.GetCurrentPolicyAsync();
                
                if (policy == null)
                {
                    return NotFound(new { error = "No active privacy policy found" });
                }

                return Ok(policy);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting current privacy policy");
                return StatusCode(500, new { error = "Internal server error" });
            }
        }

        /// <summary>
        /// Get all privacy policy versions (Public - no auth required)
        /// </summary>
        [HttpGet("history")]
        [AllowAnonymous]
        public async Task<IActionResult> GetPolicyHistory()
        {
            try
            {
                var policies = await _policyService.GetPolicyHistoryAsync();
                return Ok(policies);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting privacy policy history");
                return StatusCode(500, new { error = "Internal server error" });
            }
        }

        /// <summary>
        /// Check if current user needs to accept the latest policy
        /// </summary>
        [HttpGet("acceptance-status")]
        [Authorize]
        public async Task<IActionResult> GetAcceptanceStatus()
        {
            try
            {
                var userId = await GetCurrentUserIdAsync();
                if (userId == Guid.Empty)
                {
                    return Unauthorized(new { error = "Unable to identify current user" });
                }

                var status = await _policyService.GetAcceptanceStatusAsync(userId);
                return Ok(status);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting policy acceptance status");
                return StatusCode(500, new { error = "Internal server error" });
            }
        }

        /// <summary>
        /// Accept the current privacy policy
        /// </summary>
        [HttpPost("accept")]
        [Authorize]
        public async Task<IActionResult> AcceptPolicy([FromBody] AcceptPolicyDTO dto)
        {
            try
            {
                var userId = await GetCurrentUserIdAsync();
                if (userId == Guid.Empty)
                {
                    return Unauthorized(new { error = "Unable to identify current user" });
                }

                if (!Guid.TryParse(dto.PolicyVersionId, out var policyId))
                {
                    return BadRequest(new { error = "Invalid policy version ID" });
                }

                // Get IP address from request
                var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown";

                var acceptance = await _policyService.AcceptPolicyAsync(userId, policyId, ipAddress);
                return Ok(acceptance);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { error = ex.Message });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error accepting privacy policy");
                return StatusCode(500, new { error = "Internal server error" });
            }
        }

        /// <summary>
        /// Create a new privacy policy version (Admin only)
        /// </summary>
        [HttpPost]
        [Authorize(Policy = "RequireRole_ADMIN")]
        public async Task<IActionResult> CreatePolicy([FromBody] CreatePolicyDTO dto)
        {
            try
            {
                var adminId = await GetCurrentUserIdAsync();
                if (adminId == Guid.Empty)
                {
                    return Unauthorized(new { error = "Unable to identify current user" });
                }

                var newPolicy = await _policyService.CreatePolicyAsync(dto, adminId);
                return CreatedAtAction(nameof(GetCurrentPolicy), new { }, newPolicy);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating privacy policy");
                return StatusCode(500, new { error = "Internal server error" });
            }
        }

        /// <summary>
        /// Get acceptance statistics for a policy version (Admin only)
        /// </summary>
        [HttpGet("{policyVersionId}/stats")]
        [Authorize(Policy = "RequireRole_ADMIN")]
        public async Task<IActionResult> GetAcceptanceStats(string policyVersionId)
        {
            try
            {
                if (!Guid.TryParse(policyVersionId, out var policyId))
                {
                    return BadRequest(new { error = "Invalid policy version ID" });
                }

                var count = await _policyService.GetAcceptanceCountAsync(policyId);
                return Ok(new { policyVersionId, acceptanceCount = count });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting acceptance stats");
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

                // For simplicity, using keycloakSubjectId as userId
                // In a real implementation, you would query the user service
                if (Guid.TryParse(keycloakSubjectId, out var userId))
                {
                    return userId;
                }

                return Guid.Empty;
            }
            catch
            {
                return Guid.Empty;
            }
        }
    }
}
