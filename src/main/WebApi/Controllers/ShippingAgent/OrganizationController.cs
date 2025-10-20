// ==========================================
// WebApi.Controllers/OrganizationController.cs
// (formato igual ao StorageAreaController: [Route("[controller]")])
// ==========================================
using Microsoft.AspNetCore.Mvc;
using Application.Services.ShippingAgent;
using Application.DTO.ShippingAgent;

namespace WebApi.Controllers
{
	[ApiController]
	[Route("[controller]")]
	public class OrganizationController : ControllerBase
	{
		private readonly IOrganizationService _service;

		public OrganizationController(IOrganizationService service)
		{
			_service = service;
		}

		// US 2.2.5 — registar organização com pelo menos 1 representative
		[HttpPost]
		public async Task<IActionResult> RegisterOrganization(OrganizationRegistrationDTO dto)
		{
			var created = await _service.RegisterOrganizationAsync(dto);
			return CreatedAtAction(nameof(GetByTaxNumber), new { taxNumber = created.TaxNumber }, created);
		}

		[HttpGet("{taxNumber}")]
		public async Task<IActionResult> GetByTaxNumber(string taxNumber)
		{
			var org = await _service.GetOrganizationByTaxNumberAsync(taxNumber);
			if (org == null) return NotFound();
			return Ok(org);
		}

		[HttpGet]
		public async Task<IActionResult> GetAll()
		{
			var list = await _service.GetAllOrganizationsAsync();
			return Ok(list);
		}
	}
}
