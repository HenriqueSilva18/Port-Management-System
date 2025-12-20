namespace WebApi.Controllers.Visualization;

using Microsoft.AspNetCore.Mvc;
using System.Threading.Tasks;
using Application.Services.Visualization;
using Application.DTO.Visualization;

/// <summary>
/// API Controller for 3D visualization layout data
/// Provides port infrastructure positioning for 3D rendering.
/// </summary>
[Route("api/[controller]")]
[ApiController]
public class VisualizationController : ControllerBase
{
    private readonly IVisualizationService _visualizationService;
    private readonly ITextureService _textureService;

    public VisualizationController(IVisualizationService visualizationService, ITextureService textureService)
    {
        _visualizationService = visualizationService;
        _textureService = textureService;
    }

    /// <summary>
    /// GET: api/Visualization/port-layout-3d
    /// Gets the complete 3D port layout with all infrastructure elements
    /// </summary>
    /// <returns>Port layout with 3D positioning data for docks, storage areas, and warehouses</returns>
    [HttpGet("port-layout-3d")]
    public async Task<ActionResult<PortLayout3DDTO>> GetPortLayout3D()
    {
        var layout = await _visualizationService.GetPortLayout3DAsync();
        return Ok(layout);
    }

    /// <summary>
    /// GET: api/Visualization/textures
    /// Gets all texture configurations for 3D objects
    /// </summary>
    /// <returns>List of texture configurations</returns>
    [HttpGet("textures")]
    public async Task<ActionResult> GetTextureConfigurations()
    {
        var textures = await _textureService.GetAllTextureConfigurationsAsync();
        return Ok(textures);
    }

    /// <summary>
    /// GET: api/Visualization/textures/{objectType}
    /// Gets texture configuration for a specific object type
    /// </summary>
    /// <param name="objectType">Type of object (dock, vessel, crane, etc.)</param>
    /// <param name="objectId">Optional specific object ID</param>
    /// <returns>Texture configuration</returns>
    [HttpGet("textures/{objectType}")]
    public async Task<ActionResult> GetTextureByObjectType(string objectType, [FromQuery] string? objectId = null)
    {
        var texture = await _textureService.GetTextureByObjectTypeAsync(objectType, objectId);
        if (texture == null)
            return NotFound();
        return Ok(texture);
    }
}
