using Microsoft.AspNetCore.Mvc;
using Application.Services;
using Application.Services.StorageArea;
using Application.DTO;
using System.Threading.Tasks;

namespace WebApi.Controllers
{
    [ApiController]
    [Route("[controller]")]
    public class StorageAreaController : ControllerBase
    {
        private readonly IStorageAreaService _storageAreaService;

        public StorageAreaController(IStorageAreaService storageAreaService)
        {
            _storageAreaService = storageAreaService;
        }

        [HttpPost]
        public async Task<IActionResult> CreateStorageArea(StorageAreaDTO storageAreaDTO)
        {
            var createdStorageArea = await _storageAreaService.CreateStorageAreaAsync(storageAreaDTO);
            return CreatedAtAction(nameof(GetStorageAreaById), new { id = createdStorageArea.Id }, createdStorageArea);
        }
        
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateStorageArea(long id, StorageAreaDTO storageAreaDTO)
        {
            var result = await _storageAreaService.UpdateStorageAreaAsync(id, storageAreaDTO);
            if (result == null)
            {
                return NotFound();
            }
            return Ok(result);
        }

        [HttpGet]
        public async Task<IActionResult> GetAllStorageAreas()
        {
            var storageAreas = await _storageAreaService.GetAllStorageAreasAsync();
            return Ok(storageAreas);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetStorageAreaById(long id)
        {
            var storageArea = await _storageAreaService.GetStorageAreaByIdAsync(id);
            if (storageArea == null)
            {
                return NotFound();
            }
            return Ok(storageArea);
        }
    }
}