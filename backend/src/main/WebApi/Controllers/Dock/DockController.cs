using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Application.Services.Dock;
using Application.DTO.Dock;
using Microsoft.AspNetCore.Authorization;

namespace WebApi.Controllers.Dock
{
    // Defines the API controller for managing Docks.
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Policy = "RequireRole_ADMIN_PORT_AUTHORITY_OFFICER")]
    public class DockController : ControllerBase
    {
        private readonly IDockService _dockService;
        private readonly List<string> _errorMessages = new List<string>();

        public DockController(IDockService dockService)
        {
            _dockService = dockService;
        }

        // GET: api/Dock
        // Gets all Docks or searches for Docks based on query parameters.
        [HttpGet]
        public async Task<ActionResult<IEnumerable<DockDTO>>> GetDocks(
            [FromQuery] string? nameFilter,
            [FromQuery] string? locationFilter,
            [FromQuery] string? vesselTypeName)
        {
            var dtos = await _dockService.SearchAsync(nameFilter, locationFilter, vesselTypeName);
            return Ok(dtos);
        }

        // GET: api/Dock/{id}
        // Gets a specific Dock by its ID.
        [HttpGet("{id}")]
        public async Task<ActionResult<DockDTO>> GetDockById(string id)
        {
            var dto = await _dockService.GetByIdAsync(id);

            if (dto == null)
            {
                return NotFound($"Dock with ID '{id}' not found.");
            }

            return Ok(dto);
        }

        // PUT: api/Dock/{id}
        // Updates an existing Dock.
        [HttpPut("{id}")]
        public async Task<IActionResult> PutDock(string id, DockInputDTO inputDto)
        {
            DockDTO resultDTO = await _dockService.UpdateDockAsync(id, inputDto, _errorMessages);

            if (resultDTO == null)
            {
                // If the service returns null, return the validation errors
                return BadRequest(_errorMessages);
            }

            return Ok(resultDTO); // Return 200 OK with the updated object
        }

        // POST: api/Dock
        // Creates a new Dock.
        [HttpPost]
        public async Task<ActionResult<DockDTO>> PostDock(DockInputDTO inputDto)
        {
            // The service call now correctly matches
            DockDTO resultDto = await _dockService.CreateDockAsync(inputDto, _errorMessages);

            if (resultDto == null)
            {
                return BadRequest(_errorMessages);
            }

            // Return 201 Created
            return CreatedAtAction(nameof(GetDockById), new { id = resultDto.Id }, resultDto);
        }

        // DELETE: api/Dock/{id}
        // Deletes a Dock by its ID.
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteDock(string id)
        {
            bool success = await _dockService.DeleteAsync(id, _errorMessages);

            if (!success)
            {
                if (_errorMessages.Any(e => e.Contains("not found")))
                {
                    return NotFound(_errorMessages);
                }
                return BadRequest(_errorMessages);
            }

            return NoContent(); // Return 204 No Content on successful deletion
        }
    }
}