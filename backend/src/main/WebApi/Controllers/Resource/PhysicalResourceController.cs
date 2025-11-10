using System.Collections.Generic;
using System.Threading.Tasks;
using Application.DTO.Resource;
using Application.Services.Resource;
using Microsoft.AspNetCore.Mvc;

namespace WebApi.Controllers.Resource
{
    using Microsoft.AspNetCore.Authorization;
    
    [Authorize] // Requires authentication for all endpoints
    [ApiController]
    [Route("api/[controller]")]
    public class PhysicalResourceController : ControllerBase
    {
        private readonly IPhysicalResourceService _service;

        public PhysicalResourceController(IPhysicalResourceService service)
        {
            _service = service;
        }

        /// <summary>
        /// Creates a new physical resource.
        /// </summary>
        [HttpPost]
        public async Task<ActionResult<PhysicalResourceDTO>> Create([FromBody] NewPhysicalResourceDTO dto)
        {
            try
            {
                var result = await _service.CreateAsync(dto);
                return CreatedAtAction(nameof(Search), new { code = result.Code }, result);
            }
            catch (System.ArgumentException ex)
            {
                return BadRequest(new { error = ex.Message });
            }
            catch (System.InvalidOperationException ex)
            {
                return Conflict(new { error = ex.Message });
            }
        }

        /// <summary>
        /// Searches physical resources by filters.
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<IReadOnlyCollection<PhysicalResourceDTO>>> Search(
            [FromQuery] string? code,
            [FromQuery] string? description,
            [FromQuery] string? type,
            [FromQuery] string? status)
        {
            try
            {
                var result = await _service.SearchAsync(code, description, type, status);
                return Ok(result);
            }
            catch (System.ArgumentException ex)
            {
                return BadRequest(new { error = ex.Message });
            }
        }

        /// <summary>
        /// Updates an existing physical resource.
        /// </summary>
        [HttpPut("{code}")]
        public async Task<ActionResult<PhysicalResourceDTO>> Update(string code, [FromBody] UpdatePhysicalResourceDTO dto)
        {
            try
            {
                var result = await _service.UpdateAsync(code, dto);
                return Ok(result);
            }
            catch (System.ArgumentException ex)
            {
                return BadRequest(new { error = ex.Message });
            }
        }

        /// <summary>
        /// Changes the status of a physical resource.
        /// </summary>
        [HttpPatch("{code}/status")]
        public async Task<IActionResult> ChangeStatus(
            string code,
            [FromQuery] string newStatus,
            [FromQuery] string? reason)
        {
            try
            {
                var ok = await _service.ChangeStatusAsync(code, newStatus, reason);
                if (!ok)
                    return NotFound(new { error = $"Resource with code '{code}' not found." });
                return NoContent();
            }
            catch (System.ArgumentException ex)
            {
                return BadRequest(new { error = ex.Message });
            }
        }

        /// <summary>
        /// Gets the status change history of a physical resource.
        /// </summary>
        [HttpGet("{code}/history")]
        public async Task<ActionResult<IReadOnlyCollection<ResourceStatusHistoryDTO>>> GetStatusHistory(string code)
        {
            try
            {
                var result = await _service.GetStatusHistoryAsync(code);
                return Ok(result);
            }
            catch (System.ArgumentException ex)
            {
                return BadRequest(new { error = ex.Message });
            }
        }
    }
}