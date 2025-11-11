namespace Application.DTO.Visualization;

using System.Collections.Generic;

/// <summary>
/// Complete 3D port layout containing all infrastructure elements
/// </summary>
public class PortLayout3DDTO
{
    public List<DockLayout3DDTO> Docks { get; set; }
    public List<StorageAreaLayout3DDTO> StorageAreas { get; set; }
    public List<WarehouseLayout3DDTO> Warehouses { get; set; }

    public PortLayout3DDTO()
    {
        Docks = new List<DockLayout3DDTO>();
        StorageAreas = new List<StorageAreaLayout3DDTO>();
        Warehouses = new List<WarehouseLayout3DDTO>();
    }
}
