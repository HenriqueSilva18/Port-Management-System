namespace WebApi.Controllers.ShippingAgent;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;
using System.Threading.Tasks;
using Application.Services.ShippingAgent; // Para OrganizationService
using Application.DTO.ShippingAgent;      // Para OrganizationDTO
using System; // Para StringComparison
using System.Linq; 

[Authorize] // Requires authentication for all endpoints
[Route("api/[controller]")]
[ApiController]
public class OrganizationController : ControllerBase
{
    private readonly OrganizationService _organizationService;
   

    public OrganizationController(OrganizationService organizationService)
    {
        _organizationService = organizationService;
    }

    
    [HttpGet]
    public async Task<ActionResult<IEnumerable<OrganizationDTO>>> GetOrganizations()
    {
        var dtos = await _organizationService.GetAllAsync();
        return Ok(dtos);
    }

    
    [HttpGet("{id}")]
    public async Task<ActionResult<OrganizationDTO>> GetOrganizationById(string id)
    {
        var dto = await _organizationService.GetByIdAsync(id);
        if (dto == null)
        {
            return NotFound($"Organization with ID '{id}' not found or invalid ID format.");
        }
        return Ok(dto);
    }

   
    [HttpPost]
    public async Task<ActionResult<OrganizationDTO>> PostOrganization(OrganizationDTO dto)
    {
        var errorMessages = new List<string>();
        var resultDto = await _organizationService.Add(dto, errorMessages);

        if (resultDto != null)
        {
            return CreatedAtAction(
                nameof(GetOrganizationById),
                new { id = resultDto.Id },
                resultDto
            );
        }
        else
        {
            return BadRequest(errorMessages);
        }
    }

   
    [HttpPut("{id}")]
    public async Task<IActionResult> PutOrganization(string id, OrganizationDTO dto)
    {
        if (id != dto.Id)
        {
            return BadRequest("O ID da rota não corresponde ao ID do objeto.");
        }

        var errorMessages = new List<string>();
        bool wasUpdated = await _organizationService.Update(id, dto, errorMessages);

        if (!wasUpdated)
        {
           
            var checkIfExists = await _organizationService.GetByIdAsync(id);
            if (checkIfExists == null)
            {
                
                if (!errorMessages.Any()) {
                    errorMessages.Add($"Organization with ID '{id}' not found or invalid ID format.");
                }
                return NotFound(errorMessages); 
            }
            else
            {
                if (!errorMessages.Any()) {
                    errorMessages.Add($"Update failed for organization with ID '{id}'. Check input data for validation errors.");
                }
                return BadRequest(errorMessages); 
            }
        }

        return Ok(); 
    }

}