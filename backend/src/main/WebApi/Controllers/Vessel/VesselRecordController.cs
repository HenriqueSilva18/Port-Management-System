namespace WebApi.Controllers.Vessel;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;
using System.Threading.Tasks;
using Application.Services.Vessel;
using Application.DTO.Vessel;

[Authorize] // Requires authentication for all endpoints
[Route("api/[controller]")]
[ApiController]
public class VesselRecordController : ControllerBase
{   
    private readonly IVesselRecordService _vesselRecordService;
    
    List<string> _errorMessages = new List<string>();
    
    public VesselRecordController(IVesselRecordService vesselRecordService)
    {
        _vesselRecordService = vesselRecordService;
    }
    
    // POST: api/VesselRecord
    // Creates a new VesselRecord.
    [HttpPost]
    public async Task<ActionResult<VesselRecordDTO>> PostVesselRecord(VesselRecordDTO vesselRecordDTO)
    {
        VesselRecordDTO resultDto = await _vesselRecordService.CreateVesselRecordAsync(vesselRecordDTO, _errorMessages);
        
        if(resultDto != null)
        {
            return CreatedAtAction(
                nameof(GetVesselRecordByImo), 
                new { imo = resultDto.IMO },
                resultDto
            );
        }
        return BadRequest(new
        {
            Message = "VesselRecord creation failed",
            Errors = _errorMessages,
            Input = vesselRecordDTO
        });
        return BadRequest(_errorMessages);
    }
    
    // PUT: api/VesselRecord/IMO 9074729
    // Updates an existing VesselRecord.
    [HttpPut("{imo}")]
    public async Task<IActionResult> PutVesselRecord(string imo, VesselRecordDTO vesselRecordDTO)
    {
        // Check if the imo in the URL matches the DTO.
        if (imo != vesselRecordDTO.IMO)
        {
            return BadRequest("Mismatched IMO in URL and body.");
        }
        
        VesselRecordDTO resultDTO = await _vesselRecordService.UpdateVesselRecordAsync(imo, vesselRecordDTO, _errorMessages);

        if (resultDTO == null)
        {
            // Return 400 Bad Request if update fails (e.g., not found or validation error)
            return BadRequest(_errorMessages);
        }
        
        // Return 200 OK with the updated object.
        return Ok(resultDTO); 
    }
    
    // GET: api/VesselRecord
    // Gets all VesselRecords.
    [HttpGet]
    public async Task<ActionResult<IEnumerable<VesselRecordDTO>>> GetVesselRecords()
    {
        IEnumerable<VesselRecordDTO> dtos = await _vesselRecordService.GetAllAsync();
        return Ok(dtos);
    }
    
    // GET: api/VesselRecord/IMO 9074729
    // Gets a specific VesselRecord by its IMO.
    [HttpGet("{imo}")]
    public async Task<ActionResult<VesselRecordDTO>> GetVesselRecordByImo(string imo)
    {
        var dto = await _vesselRecordService.GetByImoAsync(imo);

        if (dto == null)
        {
            return NotFound(); 
        }

        return Ok(dto);
    }
    
    // GET: api/VesselRecord/search?imo
    // Searches for VesselRecords based on imo number.
    [HttpGet("search/imo")]
    public async Task<ActionResult<IEnumerable<VesselRecordDTO>>> SearchVesselRecordsByIMO(string? imo)
    {
        var dtos = await _vesselRecordService.SearchVesselRecordsByIMO(imo);
        return Ok(dtos);
    }
    
    // GET: api/VesselRecord/search?name
    // Searches for VesselRecords based on name.
    [HttpGet("search/name")]
    public async Task<ActionResult<IEnumerable<VesselRecordDTO>>> SearchVesselRecordsByName(string? name)
    {
        var dtos = await _vesselRecordService.SearchVesselRecordsByName(name);
        return Ok(dtos);
    }
    
    // GET: api/VesselRecord/search?operator
    // Searches for VesselRecords based on operator.
    [HttpGet("search/operator")]
    public async Task<ActionResult<IEnumerable<VesselRecordDTO>>> SearchVesselRecordsByOperator(string? op)
    {
        var dtos = await _vesselRecordService.SearchVesselRecordsByOperator(op);
        return Ok(dtos);
    }
}