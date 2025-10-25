namespace WebApi.Controllers.ShippingAgent; // Mesmo namespace

using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;
using System.Threading.Tasks;
using Application.Services.ShippingAgent; // Para OrganizationService
using Application.DTO.ShippingAgent;      // Para OrganizationDTO
using System; // Para StringComparison
using System.Linq; // Para .Any()

/**
 * Controlador API para gerir Organizações (Organizations) e os seus Representantes.
 */
[Route("api/[controller]")]
[ApiController]
public class OrganizationController : ControllerBase
{
    private readonly OrganizationService _organizationService;
    // private readonly List<string> _errorMessages = new List<string>();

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

    /**
     * PUT: api/Organization/{id}
     * Atualiza uma Organização existente e sincroniza os seus Representantes.
     * @param id O ID (string) da organização a atualizar.
     * @param dto O DTO com os dados para atualização (inclui a lista *completa* desejada de Representantes).
     */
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
            // CORRIGIDO (Tentativa 4): Se a atualização falhou,
            // verificar novamente se a organização existe.
            // Se *ainda* não existir, então a falha foi provavelmente "NotFound".
            // Caso contrário, foi uma validação ("BadRequest").
            var checkIfExists = await _organizationService.GetByIdAsync(id);
            if (checkIfExists == null)
            {
                // Mesmo que a lista de erros não contenha "não encontrada"
                // (por ex., se o erro foi no formato do ID antes do Get),
                // o estado final é que a entidade não existe para ser atualizada.
                // Adicionamos a mensagem padrão se não houver nenhuma, para clareza.
                if (!errorMessages.Any()) {
                    errorMessages.Add($"Organization with ID '{id}' not found or invalid ID format.");
                }
                return NotFound(errorMessages); // Retorna 404
            }
            else
            {
                // A organização existe, então a falha deve ter sido validação.
                // Adicionamos uma mensagem genérica se a lista estiver vazia.
                if (!errorMessages.Any()) {
                    errorMessages.Add($"Update failed for organization with ID '{id}'. Check input data for validation errors.");
                }
                return BadRequest(errorMessages); // Retorna 400
            }
        }

        return Ok(); // Retorna 200 OK em caso de sucesso
    }

    // DELETE: A remoção de uma Organização pode ter regras complexas
    // (ex: verificar se tem dependências noutras partes do sistema).
    // Implementar se necessário, garantindo a lógica de negócio no serviço.
    // [HttpDelete("{id}")]
    // public async Task<IActionResult> DeleteOrganization(string id) { ... }

}