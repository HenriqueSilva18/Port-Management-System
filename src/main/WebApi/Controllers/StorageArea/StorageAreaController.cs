using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Application.Services.StorageArea;
using Application.DTO.StorageArea;

namespace WebApi.Controllers.StorageArea
{
    [ApiController]
    [Route("api/[controller]")]
    public class StorageAreaController : ControllerBase
    {
        private readonly IStorageAreaService _storageAreaService;

        public StorageAreaController(IStorageAreaService storageAreaService)
        {
            _storageAreaService = storageAreaService;
        }

        [HttpPost]
        public async Task<IActionResult> CreateStorageArea([FromBody] StorageAreaDTO storageAreaDTO)
        {
            if (storageAreaDTO == null)
                return BadRequest("The StorageArea payload is required.");

            try
            {
                var createdStorageArea = await _storageAreaService.CreateStorageAreaAsync(storageAreaDTO);
                return CreatedAtAction(nameof(GetStorageAreaById),
                    new { id = createdStorageArea.Id },
                    createdStorageArea);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateStorageArea(string id, [FromBody] StorageAreaDTO storageAreaDTO)
        {
            var result = await _storageAreaService.UpdateStorageAreaAsync(id, storageAreaDTO);
            if (result == null)
                return NotFound();

            return Ok(result);
        }

        [HttpGet]
        public async Task<IActionResult> GetAllStorageAreas()
        {
            var storageAreas = await _storageAreaService.GetAllStorageAreasAsync();
            return Ok(storageAreas);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetStorageAreaById(string id)
        {
            var storageArea = await _storageAreaService.GetStorageAreaByIdAsync(id);
            if (storageArea == null)
            {
                return NotFound();
            }
            return Ok(storageArea);
        }
        
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteStorageArea(string id)
        {
            var result = await _storageAreaService.DeleteStorageAreaAsync(id);
            if (!result)
            {
                return NotFound();
            }
            return NoContent();
        }
    }
}