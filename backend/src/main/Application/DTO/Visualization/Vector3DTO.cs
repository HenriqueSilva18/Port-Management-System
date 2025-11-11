namespace Application.DTO.Visualization;

/// <summary>
/// Represents a 3D vector for position, rotation, or scale
/// </summary>
public class Vector3DTO
{
    public double X { get; set; }
    public double Y { get; set; }
    public double Z { get; set; }

    public Vector3DTO() { }

    public Vector3DTO(double x, double y, double z)
    {
        X = x;
        Y = y;
        Z = z;
    }
}
