namespace WebApi.Controllers.ShippingAgent;

using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;
using System.Threading.Tasks;
using Application.Services.ShippingAgent; // Para OrganizationService
using Application.DTO.ShippingAgent;      // Para OrganizationDTO
using System; // Para StringComparison
using System.Linq; 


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
    public async Task<ActionResult<OrganizationDTO>> PostOrganization(OrganizationRegistrationDTO inputDto)
    {
        // --- This mapping logic is now correct, as 'inputDto' exists ---
        var organizationDto = new OrganizationDTO
        {
            LegalName = inputDto.LegalName,
            AlternativeName = inputDto.AlternativeName,
            TaxNumber = inputDto.TaxNumber,
            Street = inputDto.Street,
            City = inputDto.City,
            PostalCode = inputDto.PostalCode,
            Country = inputDto.Country,
            Representatives = inputDto.Representatives
        };

        var errorMessages = new List<string>();
        
        // --- STEP 2: Pass the mapped 'organizationDto' to the service ---
        var resultDto = await _organizationService.Add(organizationDto, errorMessages);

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