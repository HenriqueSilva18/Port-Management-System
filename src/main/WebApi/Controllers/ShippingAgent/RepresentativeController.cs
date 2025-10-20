namespace WebApi.Controllers.ShippingAgent; // Colocado no mesmo namespace que OrganizationController

using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;
using System.Threading.Tasks;
using Application.Services.ShippingAgent; // Para RepresentativeService
using Application.DTO.ShippingAgent;      // Para RepresentativeDTO

/**
 * Controlador API para gerir Representantes (Representatives).
 * Nota: Operações de criação/remoção podem ser mais apropriadas
 * através do OrganizationController, dependendo das regras de negócio.
 */
[Route("api/[controller]")]
[ApiController]
public class RepresentativeController : ControllerBase
{
    private readonly RepresentativeService _representativeService;
    private readonly List<string> _errorMessages = new List<string>();

    public RepresentativeController(RepresentativeService representativeService)
    {
        _representativeService = representativeService;
    }

    /**
     * GET: api/Representative
     * Obtém todos os Representantes.
     */
    [HttpGet]
    public async Task<ActionResult<IEnumerable<RepresentativeDTO>>> GetRepresentatives()
    {
        var dtos = await _representativeService.GetAllAsync();
        return Ok(dtos);
    }

    /**
     * GET: api/Representative/{citizenId}
     * Obtém um Representante específico pelo seu CitizenId.
     * @param citizenId O CitizenId (string) a procurar.
     */
    [HttpGet("{citizenId}")]
    public async Task<ActionResult<RepresentativeDTO>> GetRepresentativeById(string citizenId)
    {
        var dto = await _representativeService.GetByIdAsync(citizenId);

        if (dto == null)
        {
            // Retorna 404 se não encontrado ou se o formato do ID for inválido.
            return NotFound($"Representative with Citizen ID '{citizenId}' not found or invalid ID format.");
        }

        return Ok(dto);
    }

    /**
     * POST: api/Representative
     * Cria um novo Representante (independente de Organização - usar com cuidado).
     * @param dto O DTO com os dados do novo Representante.
     */
    [HttpPost]
    public async Task<ActionResult<RepresentativeDTO>> PostRepresentative(RepresentativeDTO dto)
    {
        var resultDto = await _representativeService.Add(dto, _errorMessages);

        if (resultDto != null)
        {
            // Retorna 201 Created
            return CreatedAtAction(
                nameof(GetRepresentativeById),
                new { citizenId = resultDto.CitizenId }, // Usa CitizenId como parâmetro da rota
                resultDto
            );
        }
        else
        {
            // Retorna 400 Bad Request com erros
            return BadRequest(_errorMessages);
        }
    }

    /**
     * PUT: api/Representative/{citizenId}
     * Atualiza um Representante existente (ex: contactos).
     * @param citizenId O CitizenId (string) do representante a atualizar.
     * @param dto O DTO com os dados para atualização.
     */
    [HttpPut("{citizenId}")]
    public async Task<IActionResult> PutRepresentative(string citizenId, RepresentativeDTO dto)
    {
        // Validação de correspondência de IDs
        if (citizenId != dto.CitizenId)
        {
            return BadRequest("O Citizen ID da rota não corresponde ao Citizen ID do objeto.");
        }

        bool wasUpdated = await _representativeService.Update(citizenId, dto, _errorMessages);

        if (!wasUpdated)
        {
            // Retorna 400 ou 404 (se não encontrado) com erros
             if (_errorMessages.Contains("Not found", StringComparer.OrdinalIgnoreCase)) // Heurística para NotFound
                 return NotFound(_errorMessages);
            return BadRequest(_errorMessages);
        }

        // Retorna 200 OK ou 204 No Content
        return Ok();
    }

    // DELETE: A remoção deve provavelmente ser gerida via OrganizationController
    // para garantir as regras do agregado (ex: não remover o último representante).
}
