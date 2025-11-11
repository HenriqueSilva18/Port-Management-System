namespace Application.DTO.Visualization;

using System.Collections.Generic;

/// <summary>
/// Represents the 3D layout configuration for a storage area (container yard)
/// </summary>
public class StorageAreaLayout3DDTO
{
    public string Id { get; set; }
    public string Name { get; set; }
    public Vector3DTO Position { get; set; }
    public DimensionsDTO Dimensions { get; set; }
    public string Type { get; set; }
    
    // Storage area properties from database
    public string Location { get; set; }
    public int MaximumCapacityTEUs { get; set; }
    public int CurrentOccupancyTEUs { get; set; }
    public int AvailableCapacityTEUs { get; set; }
    public double OccupancyPercentage { get; set; }
    public List<string> ServedDockIds { get; set; }
    public Dictionary<string, double> DockDistances { get; set; }

    public StorageAreaLayout3DDTO()
    {
        Position = new Vector3DTO();
        Dimensions = new DimensionsDTO();
        Type = "container_yard";
        ServedDockIds = new List<string>();
        DockDistances = new Dictionary<string, double>();
    }
}

public class DimensionsDTO
{
    public double Width { get; set; }
    public double Height { get; set; }
    public double Depth { get; set; }

    public DimensionsDTO() { }

    public DimensionsDTO(double width, double height, double depth)
    {
        Width = width;
        Height = height;
        Depth = depth;
    }
}
