namespace WebApi.Controllers.Visualization;

using Microsoft.AspNetCore.Mvc;
using System.Threading.Tasks;
using Application.Services.Visualization;
using Application.DTO.Visualization;

/// <summary>
/// API Controller for 3D visualization layout data
/// Provides port infrastructure positioning for 3D rendering
/// </summary>
[Route("api/[controller]")]
[ApiController]
public class VisualizationController : ControllerBase
{
    private readonly IVisualizationService _visualizationService;

    public VisualizationController(IVisualizationService visualizationService)
    {
        _visualizationService = visualizationService;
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
}
