using Microsoft.AspNetCore.Mvc;
using Application.Services.Vessel;
using Application.DTO.Vessel;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;

namespace WebApi.Controllers.Vessel
{
    // Defines the API controller for managing VesselTypes.
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Policy = "RequireRole_ADMIN_PORT_AUTHORITY_OFFICER")]
    public class VesselTypeController : ControllerBase
    {
        private readonly IVesselTypeService _vesselTypeService;
        private readonly List<string> _errorMessages = new List<string>();

        public VesselTypeController(IVesselTypeService vesselTypeService)
        {
            _vesselTypeService = vesselTypeService;
        }

        // POST: api/VesselType
        // Creates a new VesselType.
        [HttpPost]
        public async Task<ActionResult<VesselTypeDTO>> CreateVesselType(VesselTypeDTO vesselTypeDTO)
        {
            VesselTypeDTO resultDTO = await _vesselTypeService.CreateVesselTypeAsync(vesselTypeDTO, _errorMessages);

            if (resultDTO != null)
            {
                // Return 201 Created with a link to the new resource.
                return CreatedAtAction(nameof(GetVesselTypeByName), new { name = resultDTO.Name }, resultDTO);
            }

            // Return 400 Bad Request with the error messages.
            return BadRequest(_errorMessages);
        }

        // PUT: api/VesselType/{name}
        // Updates an existing VesselType.
        [HttpPut("{name}")]
        public async Task<ActionResult<VesselTypeDTO>> UpdateVesselType(string name, [FromBody] UpdateVesselTypeDTO updateDTO)
        {
            VesselTypeDTO resultDTO = await _vesselTypeService.UpdateVesselTypeAsync(name, updateDTO, _errorMessages);

            if (resultDTO == null)
            {
                // Return 400 Bad Request if update fails (e.g., not found or validation error)
                return BadRequest(_errorMessages);
            }

            // Return 200 OK with the updated object.
            return Ok(resultDTO);
        }

        // GET: api/VesselType
        // Gets all VesselTypes or searches for VesselTypes based on query parameters.
        [HttpGet]
        public async Task<ActionResult<IEnumerable<VesselTypeDTO>>> GetVesselTypes([FromQuery] string? nameFilter, [FromQuery] string? descriptionFilter)
        {
            var dtos = await _vesselTypeService.SearchAsync(nameFilter, descriptionFilter);
            return Ok(dtos);
        }

        // GET: api/VesselType/{name}
        // Gets a specific VesselType by its name.
        [HttpGet("{name}")]
        public async Task<ActionResult<VesselTypeDTO>> GetVesselTypeByName(string name)
        {
            var dto = await _vesselTypeService.GetByNameAsync(name);

            if (dto == null)
            {
                return NotFound();
            }

            return Ok(dto);
        }
    }
}