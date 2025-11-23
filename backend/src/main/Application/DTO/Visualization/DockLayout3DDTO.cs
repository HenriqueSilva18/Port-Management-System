namespace Application.DTO.Visualization;

using System.Collections.Generic;

/// <summary>
/// Represents the 3D layout configuration for a dock
/// </summary>
public class DockLayout3DDTO
{
    public string Id { get; set; }
    public string Name { get; set; }
    public Vector3DTO Position { get; set; }
    public Vector3DTO Rotation { get; set; }
    public Vector3DTO Scale { get; set; }
    public Vector3DTO BerthPosition { get; set; }
    
    // Dock properties from database
    public string Location { get; set; }
    public double Length { get; set; }
    public double Depth { get; set; }
    public double MaxDraft { get; set; }
    public ICollection<string> AllowedVesselTypeNames { get; set; }

    public DockLayout3DDTO()
    {
        Position = new Vector3DTO();
        Rotation = new Vector3DTO();
        Scale = new Vector3DTO(1, 1, 1);
        BerthPosition = new Vector3DTO();
        AllowedVesselTypeNames = new List<string>();
    }
}
