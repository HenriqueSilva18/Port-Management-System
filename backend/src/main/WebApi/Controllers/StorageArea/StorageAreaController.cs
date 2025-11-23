using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Application.Services.StorageArea;
using Application.DTO.StorageArea;
using Microsoft.AspNetCore.Authorization;

namespace WebApi.Controllers.StorageArea
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Policy = "RequireRole_ADMIN_TESTER_PORT_AUTHORITY_OFFICER")]
    public class StorageAreaController : ControllerBase
    {
        private readonly IStorageAreaService _storageAreaService;

        public StorageAreaController(IStorageAreaService storageAreaService)
        {
            _storageAreaService = storageAreaService;
        }

        // POST /api/StorageArea
        [HttpPost]
        public async Task<IActionResult> CreateStorageArea([FromBody] NoIdStorageAreaDTO dto)
        {
            if (dto == null)
                return BadRequest("The StorageArea payload is required.");

            try
            {
                var created = await _storageAreaService.CreateStorageAreaAsync(dto);
                return Created("api/StorageArea", created);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // PUT /api/StorageArea/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateStorageArea(string id, [FromBody] NoIdStorageAreaDTO dto)
        {
            if (dto == null)
                return BadRequest("The StorageArea payload is required.");

            try
            {
                var updated = await _storageAreaService.UpdateStorageAreaAsync(id, dto);
                if (updated == null)
                    return NotFound($"StorageArea with id '{id}' not found.");

                return Ok(updated);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        // GET /api/StorageArea
        [HttpGet]
        public async Task<IActionResult> GetAllStorageAreas()
        {
            var storageAreas = await _storageAreaService.GetAllStorageAreasAsync();
            return Ok(storageAreas);
        }

        // GET /api/StorageArea/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetStorageAreaById(string id)
        {
            var storageArea = await _storageAreaService.GetStorageAreaByIdAsync(id);
            if (storageArea == null)
                return NotFound($"StorageArea with id '{id}' not found.");

            return Ok(storageArea);
        }

    }
}
