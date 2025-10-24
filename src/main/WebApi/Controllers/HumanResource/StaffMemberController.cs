using Microsoft.AspNetCore.Mvc;
using Application.Services.HumanResource;
using Application.DTO.HumanResource;
using System.Collections.Generic;
using System.Threading.Tasks;
using System;
// REMOVIDO: using Domain.Exceptions;

namespace WebApi.Controllers.HumanResource
{
    [Route("api/[controller]")]
    [ApiController]
    public class StaffMemberController : ControllerBase
    {
        private readonly IStaffMemberService _staffService;

        public StaffMemberController(IStaffMemberService staffService)
        {
            _staffService = staffService;
        }

        // -----------------------------------------------------
        // C R E A T E
        // -----------------------------------------------------

        // POST: api/StaffMember
        [HttpPost]
        public async Task<IActionResult> CreateStaffMember([FromBody] StaffMemberDTO staffDTO)
        {
            if (staffDTO == null) return BadRequest("Staff Member payload is required.");

            try
            {
                var result = await _staffService.CreateStaffMemberAsync(staffDTO);

                return CreatedAtAction(
                    nameof(GetStaffMemberByNumber), 
                    new { mecanographicNumber = result.MecanographicNumber }, 
                    result
                );
            }
            catch (ArgumentException ex) // Validação de domínio (ex: dados inválidos ou já existentes)
            {
                // Usa BadRequest para ArgumentException (400)
                return BadRequest(new { Message = ex.Message });
            }
        }

        // -----------------------------------------------------
        // R E A D
        // -----------------------------------------------------

        // GET: api/StaffMember
        [HttpGet]
        public async Task<IActionResult> GetStaffMembers(
            [FromQuery] string number, 
            [FromQuery] string name, 
            [FromQuery] string status)
        {
            var staff = await _staffService.GetStaffMembersAsync(number, name, status);
            return Ok(staff);
        }

        // GET: api/StaffMember/{mecanographicNumber}
        [HttpGet("{mecanographicNumber}")]
        public async Task<IActionResult> GetStaffMemberByNumber(string mecanographicNumber)
        {
            var staff = await _staffService.GetByNumberAsync(mecanographicNumber);
            if (staff == null)
                return NotFound($"Staff Member with number '{mecanographicNumber}' not found.");

            return Ok(staff);
        }

        // -----------------------------------------------------
        // U P D A T E
        // -----------------------------------------------------

        // PUT: api/StaffMember/{mecanographicNumber}
        [HttpPut("{mecanographicNumber}")]
        public async Task<IActionResult> UpdateStaffMember(string mecanographicNumber, [FromBody] StaffMemberDTO staffDTO)
        {
            if (staffDTO == null) return BadRequest("Staff Member payload is required.");

            try
            {
                var result = await _staffService.UpdateStaffMemberAsync(mecanographicNumber, staffDTO);
                
                if (result == null)
                    return NotFound($"Staff Member with number '{mecanographicNumber}' not found.");

                return Ok(result);
            }
            catch (ArgumentException ex) // Validação de domínio
            {
                return BadRequest(new { Message = ex.Message });
            }
        }
        
        // -----------------------------------------------------
        // D E L E T E
        // -----------------------------------------------------

        // DELETE: api/StaffMember/{mecanographicNumber}
        [HttpDelete("{mecanographicNumber}")]
        public async Task<IActionResult> DeleteStaffMember(string mecanographicNumber)
        {
            try
            {
                var result = await _staffService.DeleteStaffMemberAsync(mecanographicNumber);
                
                if (!result)
                {
                    return NotFound($"Staff Member with number '{mecanographicNumber}' not found.");
                }
                
                return NoContent(); 
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { Message = "An unexpected error occurred during deletion.", Detail = ex.Message });
            }
        }

        // -----------------------------------------------------
        // R E L A T I O N S H I P S (Many-to-Many)
        // -----------------------------------------------------
        
        // POST: api/StaffMember/{mecanographicNumber}/qualification/{qualificationCode}
        [HttpPost("{mecanographicNumber}/qualification/{qualificationCode}")]
        public async Task<IActionResult> AddQualification(string mecanographicNumber, string qualificationCode)
        {
            try
            {
                var result = await _staffService.AddQualificationToStaffMemberAsync(mecanographicNumber, qualificationCode);

                if (result == null)
                {
                    return NotFound($"Staff Member with number '{mecanographicNumber}' not found.");
                }
                
                return Ok(result); 
            }
            catch (ArgumentException ex)
            {
                // Captura: Qualificação não encontrada ou já existente
                return BadRequest(new { Message = ex.Message });
            }
        }

        // DELETE: api/StaffMember/{mecanographicNumber}/qualification/{qualificationCode}
        [HttpDelete("{mecanographicNumber}/qualification/{qualificationCode}")]
        public async Task<IActionResult> RemoveQualification(string mecanographicNumber, string qualificationCode)
        {
            try
            {
                var result = await _staffService.RemoveQualificationFromStaffMemberAsync(mecanographicNumber, qualificationCode);

                if (result == null)
                {
                    return NotFound($"Staff Member with number '{mecanographicNumber}' not found.");
                }
                
                return Ok(result); 
            }
            catch (ArgumentException ex)
            {
                // Captura: Qualificação não encontrada ou não possuída
                return BadRequest(new { Message = ex.Message });
            }
        }
    }
}