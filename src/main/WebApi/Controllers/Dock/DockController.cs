namespace WebApi.Controllers.Dock;

using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;
using System.Threading.Tasks;
using Application.Services.Dock;
using Application.DTO.Dock;

// Defines the API controller for managing Docks.
[Route("api/[controller]")]
[ApiController]
public class DockController : ControllerBase
{   
    private readonly IDockService _dockService;
    private readonly List<string> _errorMessages = new List<string>();
    
    public DockController(IDockService dockService)
    {
        _dockService = dockService;
    }
    
    // GET: api/Dock
    // Gets all Docks.
    [HttpGet]
    public async Task<ActionResult<IEnumerable<DockDTO>>> GetDocks()
    {
        IEnumerable<DockDTO> dtos = await _dockService.GetAllAsync();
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
    
    // GET: api/Dock/search?nameFilter=...&locationFilter=...&vesselTypeName=...
    // Searches for Docks based on query parameters.
    [HttpGet("search")]
    public async Task<ActionResult<IEnumerable<DockDTO>>> SearchDocks(
        [FromQuery] string? nameFilter, 
        [FromQuery] string? locationFilter, 
        [FromQuery] string? vesselTypeName)
    {
        var dtos = await _dockService.SearchAsync(nameFilter, locationFilter, vesselTypeName);
        return Ok(dtos);
    }
    
    // PUT: api/Dock/{id}
    // Updates an existing Dock.
    [HttpPut("{id}")]
    public async Task<IActionResult> PutDock(string id, DockDTO dto)
    {
        // Validation: the ID in the route must match the ID in the object (DTO)
        if (id != dto.Id)
        {
            return BadRequest("Route ID does not match object ID.");
        }
        
        DockDTO resultDTO = await _dockService.UpdateDockAsync(id, dto, _errorMessages);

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
    public async Task<ActionResult<DockDTO>> PostDock(DockDTO dto)
    {
        DockDTO resultDto = await _dockService.CreateDockAsync(dto, _errorMessages);

        if (resultDto == null)
        {
            // If the service returns null, return the validation errors
            return BadRequest(_errorMessages);
        }
        
        // Return 201 Created with a link to the new resource
        return CreatedAtAction(nameof(GetDockById), new { id = resultDto.Id }, resultDto);
    }
}