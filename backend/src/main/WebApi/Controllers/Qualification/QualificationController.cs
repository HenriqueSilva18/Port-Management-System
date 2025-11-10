using Microsoft.AspNetCore.Mvc;
using Application.Services.Qualification;
using Application.DTO.Qualification;
using System;
using System.Threading.Tasks;

namespace WebApi.Controllers.Qualification
{
    using Microsoft.AspNetCore.Authorization;
    
    [Authorize] // Requires authentication for all endpoints
    [ApiController]
    [Route("api/[controller]")]
    public class QualificationController : ControllerBase
    {
        private readonly IQualificationService _qualificationService;

        public QualificationController(IQualificationService qualificationService)
        {
            _qualificationService = qualificationService;
        }

        // POST /Qualification
        [HttpPost]
        public async Task<IActionResult> CreateQualification([FromBody] NameQualificationDTO nameQualificationDto)
        {
            if (nameQualificationDto == null)
                return BadRequest("The Qualification payload is required.");

            try
            {
                var createdQualification = await _qualificationService.CreateQualificationAsync(nameQualificationDto);
                
                return Created("api/Qualification", createdQualification);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        
        // PUT /Qualification/{code}
        [HttpPut("{code}")]
        public async Task<IActionResult> UpdateQualification(string code, [FromBody] NameQualificationDTO dto)
        {
            if (dto == null)
                return BadRequest("The Qualification payload is required.");

            try
            {
                var result = await _qualificationService.UpdateQualificationAsync(code, dto);
                if (result == null)
                    return NotFound($"Qualification with code '{code}' not found.");

                return Ok(result);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // GET /Qualification
        // Fulfills AC5: GetAll (if no params) and Filterable (if params are provided)
        [HttpGet]
        public async Task<IActionResult> GetQualifications([FromQuery] string? code = null, [FromQuery] string? name = null)
        {
            var qualifications = await _qualificationService.GetQualificationsAsync(code, name);
            return Ok(qualifications);
        }

        
        // DELETE /Qualification/{code}
        [HttpDelete("{code}")]
        public async Task<IActionResult> DeleteQualification(string code)
        {
            try
            {
                var result = await _qualificationService.DeleteQualificationAsync(code);
                if (!result)
                {
                    return NotFound($"Qualification with code '{code}' not found.");
                }
                return NoContent(); // Standard 204 response for successful delete
            }
            catch (InvalidOperationException ex)
            {
                // Catches business rule violations (e.g., "qualification in use")
                return BadRequest(ex.Message);
            }
        }
    }
}