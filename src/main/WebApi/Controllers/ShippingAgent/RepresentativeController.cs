namespace WebApi.Controllers.ShippingAgent
{
    using Microsoft.AspNetCore.Mvc;
    using System;
    using System.Collections.Generic;
    using System.Threading.Tasks;

    using Application.Services.ShippingAgent;
    using Application.DTO.ShippingAgent;

    [ApiController]
    public class RepresentativeController : ControllerBase
    {
        private readonly IRepresentativeService _service;

        public RepresentativeController(IRepresentativeService service)
        {
            _service = service;
        }

        // ========================= ROTAS ANINHADAS POR ORGANIZATION =========================

        /// <summary>
        /// Lista os representatives de uma Organization.
        /// </summary>
        [HttpGet("api/Organization/{organizationIdentifier}/Representative")]
        public async Task<ActionResult<IEnumerable<RepresentativeDTO>>> GetAll(string organizationIdentifier)
        {
            try
            {
                var list = await _service.GetByOrganizationAsync(organizationIdentifier);
                return Ok(list);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new[] { ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new[] { ex.Message });
            }
        }

        /// <summary>
        /// Obtém um representative por CitizenId dentro da Organization.
        /// </summary>
        [HttpGet("api/Organization/{organizationIdentifier}/Representative/{citizenId}")]
        public async Task<ActionResult<RepresentativeDTO>> GetById(string organizationIdentifier, string citizenId)
        {
            try
            {
                var dto = await _service.GetByIdAsync(organizationIdentifier, citizenId);
                if (dto == null) return NotFound();
                return Ok(dto);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new[] { ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new[] { ex.Message });
            }
        }

        /// <summary>
        /// Cria um representative associado à Organization.
        /// </summary>
        [HttpPost("api/Organization/{organizationIdentifier}/Representative")]
        public async Task<ActionResult<RepresentativeDTO>> Create(
            string organizationIdentifier,
            [FromBody] RepresentativeDTO dto)
        {
            var errors = new List<string>();
            try
            {
                var created = await _service.CreateAsync(organizationIdentifier, dto, errors);
                if (errors.Count > 0) return BadRequest(errors);
                if (created == null) return BadRequest(new[] { "Não foi possível criar o Representative." });

                return CreatedAtAction(
                    nameof(GetById),
                    new { organizationIdentifier, citizenId = created.CitizenId },
                    created
                );
            }
            catch (ArgumentException ex)
            {
                errors.Add(ex.Message);
                return BadRequest(errors);
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new[] { ex.Message });
            }
        }

        /// <summary>
        /// Atualiza contactos (email/phone) do representative na Organization.
        /// </summary>
        [HttpPut("api/Organization/{organizationIdentifier}/Representative/{citizenId}")]
        public async Task<ActionResult> Update(
            string organizationIdentifier,
            string citizenId,
            [FromBody] RepresentativeDTO dto)
        {
            var errors = new List<string>();
            try
            {
                var ok = await _service.UpdateContactAsync(organizationIdentifier, citizenId, dto, errors);
                if (!ok) return BadRequest(errors);
                return NoContent();
            }
            catch (ArgumentException ex)
            {
                errors.Add(ex.Message);
                return BadRequest(errors);
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new[] { ex.Message });
            }
        }

        /// <summary>
        /// Desativa (ou remove do agregado) um representative da Organization.
        /// </summary>
        [HttpDelete("api/Organization/{organizationIdentifier}/Representative/{citizenId}")]
        public async Task<ActionResult> Deactivate(string organizationIdentifier, string citizenId)
        {
            var errors = new List<string>();
            try
            {
                var ok = await _service.DeactivateAsync(organizationIdentifier, citizenId, errors);
                if (!ok) return BadRequest(errors);
                return NoContent();
            }
            catch (ArgumentException ex)
            {
                errors.Add(ex.Message);
                return BadRequest(errors);
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new[] { ex.Message });
            }
        }
    }
}
