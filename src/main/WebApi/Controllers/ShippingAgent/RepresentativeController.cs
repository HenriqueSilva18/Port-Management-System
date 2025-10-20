// ==============================
// WebApi.Controllers/RepresentativeController.cs
// ==============================
using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Application.Services.ShippingAgent;
using Application.DTO.ShippingAgent;

namespace WebApi.Controllers
{
	[ApiController]
	[Route("[controller]")]
	public class RepresentativeController : ControllerBase
	{
		private readonly IRepresentativeService _service;

		public RepresentativeController(IRepresentativeService service)
		{
			_service = service;
		}

		// US 2.2.6 — Create
		[HttpPost]
		public async Task<IActionResult> Create([FromBody] RepresentativeDTO dto)
		{
			var created = await _service.CreateRepresentativeAsync(dto);
			return CreatedAtAction(nameof(GetByOrganization),
				new { organizationTaxNumber = created.OrganizationTaxNumber }, created);
		}

		// US 2.2.6 — Update
		[HttpPut]
		public async Task<IActionResult> Update([FromBody] RepresentativeDTO dto)
		{
			var updated = await _service.UpdateRepresentativeAsync(dto);
			if (updated == null) return NotFound();
			return Ok(updated);
		}

		// US 2.2.6 — Deactivate
		[HttpPatch("{id:guid}/deactivate")]
		public async Task<IActionResult> Deactivate(Guid id)
		{
			var ok = await _service.DeactivateRepresentativeAsync(id);
			if (!ok) return NotFound();
			return NoContent();
		}

		// Listar representantes por organização
		[HttpGet("by-organization/{organizationTaxNumber}")]
		public async Task<IActionResult> GetByOrganization(string organizationTaxNumber)
		{
			var reps = await _service.GetByOrganizationAsync(organizationTaxNumber);
			return Ok(reps);
		}
	}
}
