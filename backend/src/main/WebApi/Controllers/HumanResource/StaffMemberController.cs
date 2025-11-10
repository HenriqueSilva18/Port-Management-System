using Application.DTO.HumanResource;
using Application.Services.HumanResource;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Threading.Tasks;

namespace WebApi.Controllers.HumanResource
{
    using Microsoft.AspNetCore.Authorization;
    
    [Authorize] // Requires authentication for all endpoints
    [ApiController]
    [Route("api/[controller]")]
    public class StaffMemberController : ControllerBase
    {
        private readonly IStaffMemberService _service;

        public StaffMemberController(IStaffMemberService service)
        {
            _service = service;
        }

        
        [HttpGet("{mecanographicNumber}", Name = "GetStaffMemberByNumberRoute")]
        public async Task<IActionResult> GetStaffMemberByNumber(string mecanographicNumber)
        {
            var dto = await _service.GetByNumberAsync(mecanographicNumber);
            if (dto == null)
                return NotFound($"Staff Member with number '{mecanographicNumber}' not found.");

            return Ok(dto);
        }

        
        [HttpGet]
        public async Task<IActionResult> GetStaffMembers([FromQuery] string number, [FromQuery] string name, [FromQuery] string status)
        {
            var list = await _service.GetStaffMembersAsync(number, name, status);
            return Ok(list);
        }

        
        [HttpPost]
        public async Task<IActionResult> CreateStaffMember([FromBody] StaffMemberDTO dto)
        {
            if (dto == null)
                return BadRequest("Staff Member payload is required.");

            try
            {
                var created = await _service.CreateStaffMemberAsync(dto);
                return CreatedAtRoute(
                    "GetStaffMemberByNumberRoute",
                    new { mecanographicNumber = created.MecanographicNumber },
                    created
                );
            }
            catch (ArgumentException ex)
            {
               
                return BadRequest(ex.Message);
            }
        }

        
        [HttpPut("{mecanographicNumber}")]
        public async Task<IActionResult> UpdateStaffMember(string mecanographicNumber, [FromBody] StaffMemberDTO update)
        {
            try
            {
                var updated = await _service.UpdateStaffMemberAsync(mecanographicNumber, update);
                if (updated == null)
                    return NotFound($"Staff Member with number '{mecanographicNumber}' not found.");

                return Ok(updated);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        
        [HttpDelete("{mecanographicNumber}")]
        public async Task<IActionResult> DeleteStaffMember(string mecanographicNumber)
        {
            var ok = await _service.DeleteStaffMemberAsync(mecanographicNumber);
            if (!ok)
                return NotFound($"Staff Member with number '{mecanographicNumber}' not found.");

            return NoContent();
        }

        
        [HttpPut("{mecanographicNumber}/qualification/{qualificationCode}")]
        public async Task<IActionResult> AddQualification(string mecanographicNumber, string qualificationCode)
        {
            try
            {
                var dto = await _service.AddQualificationToStaffMemberAsync(mecanographicNumber, qualificationCode);
                if (dto == null)
                    return NotFound($"Staff Member with number '{mecanographicNumber}' not found.");
                return Ok(dto);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
        }

  
        [HttpDelete("{mecanographicNumber}/qualification/{qualificationCode}")]
        public async Task<IActionResult> RemoveQualification(string mecanographicNumber, string qualificationCode)
        {
            try
            {
                var dto = await _service.RemoveQualificationFromStaffMemberAsync(mecanographicNumber, qualificationCode);
                if (dto == null)
                    return NotFound($"Staff Member with number '{mecanographicNumber}' not found.");
                return Ok(dto);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
        }
    }
}
