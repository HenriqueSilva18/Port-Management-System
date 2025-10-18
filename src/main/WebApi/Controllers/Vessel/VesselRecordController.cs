namespace WebApi.Controllers.Vessel;

using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;
using System.Threading.Tasks;
using Application.Services.Vessel;
using Application.DTO.Vessel;

[Route("api/[controller]")]
[ApiController]
public class VesselRecordController : ControllerBase
{   
    private readonly VesselRecordService _vesselRecordService;
    
    List<string> _errorMessages = new List<string>();
    
    public VesselRecordController(VesselRecordService vesselRecordService)
    {
        _vesselRecordService = vesselRecordService;
    }
    
    // GET: api/VesselRecord
    [HttpGet]
    public async Task<ActionResult<IEnumerable<VesselRecordDTO>>> GetVesselRecords()
    {
        IEnumerable<VesselRecordDTO> dtos = await _vesselRecordService.GetAllAsync();
        return Ok(dtos);
    }
    
    // GET: api/VesselRecord/IMO 9074729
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
    
    // PUT: api/VesselRecord/IMO 9074729
    [HttpPut("{imo}")]
    public async Task<IActionResult> PutVesselRecord(string imo, VesselRecordDTO dto)
    {
        if (imo != dto.IMO)
        {
            return BadRequest("O IMO da rota não corresponde ao IMO do objeto.");
        }
        
        bool wasUpdated = await _vesselRecordService.Update(imo, dto, _errorMessages);

        if (!wasUpdated)
        {
            return BadRequest(_errorMessages);
        }
        
        return Ok(); 
    }
    
    // POST: api/VesselRecord
    [HttpPost]
    public async Task<ActionResult<VesselRecordDTO>> PostVesselRecord(VesselRecordDTO dto)
    {
        VesselRecordDTO resultDto = await _vesselRecordService.Add(dto, _errorMessages);

        if(resultDto != null)
        {
            return CreatedAtAction(
                nameof(GetVesselRecordByImo), 
                new { imo = resultDto.IMO },
                resultDto
            );
        }
        else
        {
            return BadRequest(_errorMessages);
        }
    }
}