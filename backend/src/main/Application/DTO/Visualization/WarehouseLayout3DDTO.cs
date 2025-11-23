namespace Application.DTO.Visualization;

using System.Collections.Generic;

/// <summary>
/// Represents the 3D layout configuration for a warehouse
/// Warehouses are storage areas with type="Warehouse"
/// </summary>
public class WarehouseLayout3DDTO
{
    public string Id { get; set; }
    public string Name { get; set; }
    public Vector3DTO Position { get; set; }
    public DimensionsDTO Dimensions { get; set; }
    
    // Warehouse properties from database (same as storage area)
    public string Location { get; set; }
    public int MaximumCapacityTEUs { get; set; }
    public int CurrentOccupancyTEUs { get; set; }
    public int AvailableCapacityTEUs { get; set; }
    public double OccupancyPercentage { get; set; }
    public List<string> ServedDockIds { get; set; }
    public Dictionary<string, double> DockDistances { get; set; }

    public WarehouseLayout3DDTO()
    {
        Position = new Vector3DTO();
        Dimensions = new DimensionsDTO();
        ServedDockIds = new List<string>();
        DockDistances = new Dictionary<string, double>();
    }
}
