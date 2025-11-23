namespace Application.Services.Visualization;

using System.Threading.Tasks;
using Application.DTO.Visualization;

/// <summary>
/// Service interface for 3D visualization layout data
/// </summary>
public interface IVisualizationService
{
    /// <summary>
    /// Gets the complete 3D port layout with all infrastructure elements
    /// </summary>
    /// <returns>Port layout with 3D positioning data</returns>
    Task<PortLayout3DDTO> GetPortLayout3DAsync();
}
