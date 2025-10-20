namespace WebApi.Controllers.ShippingAgent; // Mesmo namespace

using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;
using System.Threading.Tasks;
using Application.Services.ShippingAgent; // Para OrganizationService
using Application.DTO.ShippingAgent;      // Para OrganizationDTO

/**
 * Controlador API para gerir Organizações (Organizations) e os seus Representantes.
 */
[Route("api/[controller]")]
[ApiController]
public class OrganizationController : ControllerBase
{
    private readonly OrganizationService _organizationService;
    private readonly List<string> _errorMessages = new List<string>();

    public OrganizationController(OrganizationService organizationService)
    {
        _organizationService = organizationService;
    }

    /**
     * GET: api/Organization
     * Obtém todas as Organizações (incluindo Representantes).
     */
    [HttpGet]
    public async Task<ActionResult<IEnumerable<OrganizationDTO>>> GetOrganizations()
    {
        var dtos = await _organizationService.GetAllAsync();
        return Ok(dtos);
    }

    /**
     * GET: api/Organization/{id}
     * Obtém uma Organização específica pelo seu ID (incluindo Representantes).
     * @param id O ID (string, ex: "ORG1234567") da organização a procurar.
     */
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

    /**
     * POST: api/Organization
     * Cria uma nova Organização e os seus Representantes iniciais.
     * @param dto O DTO com os dados da nova Organização e Representantes.
     */
    [HttpPost]
    public async Task<ActionResult<OrganizationDTO>> PostOrganization(OrganizationDTO dto)
    {
        var resultDto = await _organizationService.Add(dto, _errorMessages);

        if (resultDto != null)
        {
            // Retorna 201 Created
            return CreatedAtAction(
                nameof(GetOrganizationById),
                new { id = resultDto.Id }, // Usa o ID da organização como parâmetro da rota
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
     * PUT: api/Organization/{id}
     * Atualiza uma Organização existente e sincroniza os seus Representantes.
     * @param id O ID (string) da organização a atualizar.
     * @param dto O DTO com os dados para atualização (inclui a lista *completa* desejada de Representantes).
     */
    [HttpPut("{id}")]
    public async Task<IActionResult> PutOrganization(string id, OrganizationDTO dto)
    {
        // Validação de correspondência de IDs
        if (id != dto.Id)
        {
            return BadRequest("O ID da rota não corresponde ao ID do objeto.");
        }

        bool wasUpdated = await _organizationService.Update(id, dto, _errorMessages);

        if (!wasUpdated)
        {
             // Retorna 400 ou 404 (se não encontrado) com erros
             if (_errorMessages.Contains("Not found", StringComparer.OrdinalIgnoreCase))
                 return NotFound(_errorMessages);
            return BadRequest(_errorMessages);
        }

        // Retorna 200 OK ou 204 No Content
        return Ok();
    }

    // DELETE: A remoção de uma Organização pode ter regras complexas
    // (ex: verificar se tem dependências noutras partes do sistema).
    // Implementar se necessário, garantindo a lógica de negócio no serviço.
    // [HttpDelete("{id}")]
    // public async Task<IActionResult> DeleteOrganization(string id) { ... }

}
