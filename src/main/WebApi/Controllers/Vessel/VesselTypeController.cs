using Microsoft.AspNetCore.Mvc;
using System.Collections.Generic;
using System.Threading.Tasks;

using Application.Services.Vessel;
using Application.DTO.Vessel;

namespace WebApi.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class VesselTypeController : ControllerBase
    {   
        private readonly VesselTypeService _vesselTypeService;
        
        List<string> _errorMessages = new List<string>();

        public VesselTypeController(VesselTypeService vesselTypeService)
        {
            _vesselTypeService = vesselTypeService;
        }


        // GET: api/VesselType
        [HttpGet]
        public async Task<ActionResult<IEnumerable<VesselTypeDTO>>> GetVesselTypes()
        {
            IEnumerable<VesselTypeDTO> dtos = await _vesselTypeService.GetAllAsync();
            return Ok(dtos);
        }



        // GET: api/VesselType/{name}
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
        
        // PUT: api/VesselType/{name}
        [HttpPut("{name}")]
        public async Task<IActionResult> PutVesselType(string name, VesselTypeDTO dto)
        {
            if (name != dto.Name)
            {
                return BadRequest();
            }
            
            bool wasUpdated = await _vesselTypeService.Update(name, dto, _errorMessages);

            if (!wasUpdated)
            {
                return BadRequest(_errorMessages);
            }
            
            return Ok();
        }
        
        // POST: api/VesselType
        [HttpPost]
        public async Task<ActionResult<VesselTypeDTO>> PostVesselType(VesselTypeDTO dto)
        {
            VesselTypeDTO resultDto = await _vesselTypeService.Add(dto, _errorMessages);

            if(resultDto != null)
                return CreatedAtAction(nameof(GetVesselTypeByName), new { name = resultDto.Name }, resultDto);
            else
                return BadRequest(_errorMessages);
        }
    }
}