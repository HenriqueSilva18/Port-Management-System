using Microsoft.AspNetCore.Mvc;
using Application.Services.Qualification;
using Application.DTO.Qualification;
using System;
using System.Threading.Tasks;

namespace WebApi.Controllers.Qualification
{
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
        public async Task<IActionResult> CreateQualification([FromBody] QualificationDTO qualificationDTO)
        {
            if (qualificationDTO == null)
                return BadRequest("The Qualification payload is required.");

            try
            {
                var createdQualification = await _qualificationService.CreateQualificationAsync(qualificationDTO);
                
                return CreatedAtAction(nameof(GetQualificationByCode),
                    new { code = createdQualification.Code },
                    createdQualification);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        
        // PUT /Qualification/{code}
        [HttpPut("{code}")]
        public async Task<IActionResult> UpdateQualification(string code, [FromBody] QualificationDTO qualificationDTO)
        {
            if (qualificationDTO == null)
                return BadRequest("The Qualification payload is required.");

            try
            {
                var result = await _qualificationService.UpdateQualificationAsync(code, qualificationDTO);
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
        public async Task<IActionResult> GetQualifications([FromQuery] string code, [FromQuery] string name)
        {
            var qualifications = await _qualificationService.GetQualificationsAsync(code, name);
            return Ok(qualifications);
        }

        // GET /Qualification/{code}
        [HttpGet("{code}")]
        public async Task<IActionResult> GetQualificationByCode(string code)
        {
            var qualification = await _qualificationService.GetQualificationByCodeAsync(code);
            if (qualification == null)
            {
                return NotFound($"Qualification with code '{code}' not found.");
            }
            return Ok(qualification);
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