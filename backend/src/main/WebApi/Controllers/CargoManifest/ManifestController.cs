using Microsoft.AspNetCore.Mvc;
using Application.Services.CargoManifest;
using Application.DTO.CargoManifest;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace WebApi.Controllers.CargoManifest
{
    using Microsoft.AspNetCore.Authorization;
    
    // Controller for managing Manifest aggregates.
    [Authorize] // Requires authentication for all endpoints
    [Route("api/[controller]")]
    [ApiController]
    public class ManifestController : ControllerBase
    {
        private readonly IManifestService _manifestService;
        private readonly List<string> _errorMessages = new List<string>();

        public ManifestController(IManifestService manifestService)
        {
            _manifestService = manifestService;
        }
        
        // GET: api/Manifest
        // Gets all manifests.
        [HttpGet]
        public async Task<ActionResult<IEnumerable<ManifestDTO>>> GetManifests()
        {
            IEnumerable<ManifestDTO> manifests = await _manifestService.GetAllAsync();
            return Ok(manifests);
        }
        
        // GET: api/Manifest/{id}
        // Gets a specific manifest by its ID.
        [HttpGet("{id}")]
        public async Task<ActionResult<ManifestDTO>> GetManifestById(string id)
        {
            var manifestDTO = await _manifestService.GetByIdAsync(id);

            if (manifestDTO == null)
            {
                return NotFound();
            }

            return Ok(manifestDTO);
        }
        
        // GET: api/Manifest/notification/{notificationId}
        // Gets all manifests associated with a specific notification.
        [HttpGet("notification/{notificationId}")]
        public async Task<ActionResult<IEnumerable<ManifestDTO>>> GetManifestsByNotificationId(string notificationId)
        {
            var manifests = await _manifestService.GetByNotificationIdAsync(notificationId);
            return Ok(manifests);
        }
        
        // POST: api/Manifest
        // Creates a new Manifest aggregate root.
        [HttpPost]
        public async Task<ActionResult<ManifestDTO>> PostManifest(ManifestInputDTO manifestDTO)
        {
            ManifestDTO resultDTO = await _manifestService.AddManifestAsync(manifestDTO, _errorMessages);

            if (resultDTO != null)
            {
                return CreatedAtAction(nameof(GetManifestById), new { id = resultDTO.Id }, resultDTO);
            }
            
            return BadRequest(_errorMessages);
        }
        
        // POST: api/Manifest/{manifestId}/entries
        // Adds a new ManifestEntry (like a container) to an existing Manifest.
        [HttpPost("{manifestId}/entries")]
        public async Task<ActionResult<ManifestDTO>> PostManifestEntry(string manifestId, [FromBody] ManifestEntryInputDTO entryDTO)
        {
            ManifestDTO updatedManifestDTO = await _manifestService.AddEntryToManifestAsync(manifestId, entryDTO, _errorMessages);

            if (updatedManifestDTO == null)
            {
                return BadRequest(_errorMessages);
            }

            // Returns the complete, updated Manifest aggregate
            return Ok(updatedManifestDTO);
        }
    }
}