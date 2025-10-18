namespace WebApi.Controllers.Dock;

using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;
using System.Threading.Tasks;
using Application.Services.Dock;
using Application.DTO.Dock;

[Route("api/[controller]")]
[ApiController]
public class DockController : ControllerBase
{   
    private readonly DockService _dockService;
    
    List<string> _errorMessages = new List<string>();
    
    public DockController(DockService dockService)
    {
        _dockService = dockService;
    }
    
    // GET: api/Dock
    [HttpGet]
    public async Task<ActionResult<IEnumerable<DockDTO>>> GetDocks()
    {
        IEnumerable<DockDTO> dtos = await _dockService.GetAllAsync();
        return Ok(dtos);
    }
    
    // GET: api/Dock/DCK1234567
    [HttpGet("{id}")]
    public async Task<ActionResult<DockDTO>> GetDockById(string id)
    {
        var dto = await _dockService.GetByIdAsync(id);

        if (dto == null)
        {
            return NotFound(); 
        }

        return Ok(dto);
    }
    
    // PUT: api/Dock/DCK1234567
    [HttpPut("{id}")]
    public async Task<IActionResult> PutDock(string id, DockDTO dto)
    {
        // Validação: o ID na rota deve ser o mesmo do objeto (DTO)
        if (id != dto.Id)
        {
            return BadRequest("O ID da rota não corresponde ao ID do objeto.");
        }
        
        bool wasUpdated = await _dockService.Update(id, dto, _errorMessages);

        if (!wasUpdated)
        {
            // Se o serviço retornar 'false', devolve os erros de validação
            return BadRequest(_errorMessages);
        }
        
        return Ok(); 
    }
    
    // POST: api/Dock
    [HttpPost]
    public async Task<ActionResult<DockDTO>> PostDock(DockDTO dto)
    {
        DockDTO resultDto = await _dockService.Add(dto, _errorMessages);

        if(resultDto != null)
        {
            return CreatedAtAction(
                nameof(GetDockById), 
                new { id = resultDto.Id },
                resultDto
            );
        }
        else
        {
            return BadRequest(_errorMessages);
        }
    }
}