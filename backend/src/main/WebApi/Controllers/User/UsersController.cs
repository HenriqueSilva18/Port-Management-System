using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using DataModel.Repository; 
using Microsoft.EntityFrameworkCore;
using DataModel.Model.User;

namespace WebApi.Controllers.User
{
    [Authorize] // Só para utilizadores logados no Keycloak
    [ApiController]
    [Route("api/[controller]")]
    public class UsersController : ControllerBase
    {
        private readonly PiraeusPortContext _context;

        public UsersController(PiraeusPortContext context)
        {
            _context = context;
        }
        [HttpGet("me")]
        public async Task<IActionResult> GetMe()
        {
            Console.WriteLine("========== REQUEST HEADERS ==========");
            foreach (var header in Request.Headers)
            {
                Console.WriteLine($"{header.Key}: {header.Value}");
            }
            Console.WriteLine("=====================================");

            // Log de TODAS as claims
            Console.WriteLine("========== USER CLAIMS ==========");
            var claimsList = User.Claims.Select(c => new { c.Type, c.Value }).ToList();
            foreach (var claim in claimsList)
            {
                Console.WriteLine($"{claim.Type}: {claim.Value}");
            }
            Console.WriteLine("=================================");

            var keycloakSubjectId = User.FindFirstValue(ClaimTypes.NameIdentifier) 
                                    ?? User.FindFirstValue("sub");
            var email = User.FindFirstValue(ClaimTypes.Email) 
                        ?? User.FindFirstValue("email");

            if (keycloakSubjectId == null || email == null)
            {
                Console.WriteLine($"❌ Missing claims - sub: {keycloakSubjectId}, email: {email}");
        
                return BadRequest(new 
                { 
                    ErrorMessage = "Token inválido. 'sub' ou 'email' estão em falta.",
                    ReceivedClaims = claimsList 
                });
            }

            // O código normal (se as claims existirem)
            var appUser = await _context.ApplicationUsers
                .FirstOrDefaultAsync(u => u.KeycloakSubjectId == keycloakSubjectId);

            if (appUser == null)
            {
                appUser = await _context.ApplicationUsers
                    .FirstOrDefaultAsync(u => u.Email == email && string.IsNullOrEmpty(u.KeycloakSubjectId));
        
                if (appUser != null)
                {
                    appUser.KeycloakSubjectId = keycloakSubjectId;
                    await _context.SaveChangesAsync();
                }
                else
                {
                    return Unauthorized("Utilizador não registado no sistema.");
                }
            }
    
            if (appUser.Status != UserStatus.ACTIVE)
            {
                return Unauthorized($"Conta inativa (Status: {appUser.Status})");
            }

            return Ok(new 
            {
                id = appUser.Id,
                email = appUser.Email,
                name = appUser.Name,
                role = appUser.Role.ToString()
            });
        }
    }
}