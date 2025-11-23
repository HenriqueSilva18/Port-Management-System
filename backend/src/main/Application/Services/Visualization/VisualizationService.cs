namespace Application.Services.Visualization;

using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Application.DTO.Visualization;
using Application.Services.Dock;
using Application.Services.StorageArea;
using Microsoft.Extensions.Logging;

/// <summary>
/// Service for providing 3D visualization layout data
/// Maps existing dock and storage area data to 3D positions
/// </summary>
public class VisualizationService : IVisualizationService
{
    private readonly IDockService _dockService;
    private readonly IStorageAreaService _storageAreaService;
    private readonly Microsoft.Extensions.Logging.ILogger<VisualizationService> _logger;

    public VisualizationService(IDockService dockService, IStorageAreaService storageAreaService, Microsoft.Extensions.Logging.ILogger<VisualizationService> logger)
    {
        _dockService = dockService;
        _storageAreaService = storageAreaService;
        _logger = logger;
    }

    public async Task<PortLayout3DDTO> GetPortLayout3DAsync()
    {
        var layout = new PortLayout3DDTO();

        // Get all docks and map to 3D layout
        var docks = await _dockService.GetAllAsync();
        layout.Docks = MapDocksTo3DLayout(docks);

        // Get all storage areas and map to 3D layout
        var storageAreas = await _storageAreaService.GetAllStorageAreasAsync();
        var allStorageAreas = storageAreas.ToList();
        
        // Separate storage areas by type
        var containerYards = allStorageAreas.Where(sa => sa.Type.Equals("Yard", StringComparison.OrdinalIgnoreCase)).ToList();
        var warehouses = allStorageAreas.Where(sa => sa.Type.Equals("Warehouse", StringComparison.OrdinalIgnoreCase)).ToList();
        
        // Map container yards to their positions
        layout.StorageAreas = MapStorageAreasTo3DLayout(containerYards);
        
        // Map warehouses to their positions (using warehouse-specific layout)
        layout.Warehouses = MapWarehousesTo3DLayout(warehouses);

        return layout;
    }

    /// <summary>
    /// Maps docks to 3D layout positions based on their location
    /// Only includes docks with valid locations, one per location
    /// </summary>
    private List<DockLayout3DDTO> MapDocksTo3DLayout(IEnumerable<Application.DTO.Dock.DockDTO> docks)
    {
        var layout3D = new List<DockLayout3DDTO>();

        // Port configuration
        const double portEdge = 250.0;
        const double dockHeight = 0.0;

        // Define valid locations and their 3D positions
        // Note: Positions are calculated so docks are flush against the port ground edges
        // For docks, we use the actual depth from the database to calculate proper positioning
        var locationMappings = new Dictionary<string, (double X, double Z, double Rotation, double Scale)>(StringComparer.OrdinalIgnoreCase)
        {
            // West wall docks (perpendicular) - dock extends outward from west edge
            // X position: -portEdge (at the edge), dock extends in -X direction
            { "West Berth 1", (-portEdge, 60.0, -Math.PI / 2, 0.9) },
            { "West Berth 2", (-portEdge, 180.0, -Math.PI / 2, 0.9) },
            
            // South wall docks (horizontal) - dock extends outward from south edge
            // Z position: portEdge (at the edge), dock extends in +Z direction
            { "South Berth 1", (-160.0, portEdge, 0.0, 1.0) },
            { "South Berth 2", (0.0, portEdge, 0.0, 1.0) },
            { "South Berth 3", (160.0, portEdge, 0.0, 1.0) },
            
            // East wall docks (perpendicular) - dock extends outward from east edge
            // X position: portEdge (at the edge), dock extends in +X direction
            { "East Berth 1", (portEdge, 60.0, Math.PI / 2, 0.9) },
            { "East Berth 2", (portEdge, 180.0, Math.PI / 2, 0.9) }
        };

        // Track which locations have been used (to avoid duplicates)
        var usedLocations = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        // Filter and map docks by location
        foreach (var dock in docks)
        {
            // Skip if location is not in our valid list
            if (string.IsNullOrWhiteSpace(dock.Location))
                continue;

            if (!locationMappings.ContainsKey(dock.Location))
            {
                _logger.LogWarning("Dock {DockId} has unknown location: '{Location}'. It will not be visualized.", dock.Id, dock.Location);
                continue;
            }

            // Skip if we already have a dock for this location
            if (usedLocations.Contains(dock.Location))
                continue;

            // Mark location as used
            usedLocations.Add(dock.Location);

            // Get the 3D configuration for this location
            var config = locationMappings[dock.Location];
            
            // Calculate position offset based on dock depth to make it flush against port edge
            // The dock should extend entirely outside the port, not overlap
            double halfDepth = dock.Depth / 2.0;
            double posX = config.X;
            double posZ = config.Z;
            
            // Adjust position based on rotation to offset by half depth in the correct direction
            if (Math.Abs(config.Rotation) < 0.1) // South docks (rotation ~0)
            {
                posZ += halfDepth; // Move outward in +Z direction
            }
            else if (Math.Abs(config.Rotation - Math.PI / 2) < 0.1) // East docks (rotation ~90°)
            {
                posX += halfDepth; // Move outward in +X direction
            }
            else if (Math.Abs(config.Rotation + Math.PI / 2) < 0.1) // West docks (rotation ~-90°)
            {
                posX -= halfDepth; // Move outward in -X direction
            }

            layout3D.Add(new DockLayout3DDTO
            {
                Id = dock.Id,
                Name = dock.Name,
                Position = new Vector3DTO(posX, dockHeight, posZ),
                Rotation = new Vector3DTO(0, config.Rotation, 0),
                Scale = new Vector3DTO(config.Scale, 1, 1),
                BerthPosition = new Vector3DTO(posX, dockHeight, posZ + halfDepth),
                
                // Dock properties from database
                Location = dock.Location,
                Length = dock.Length,
                Depth = dock.Depth,
                MaxDraft = dock.MaxDraft,
                AllowedVesselTypeNames = dock.AllowedVesselTypeNames
            });
        }

        return layout3D;
    }

    /// <summary>
    /// Maps storage areas to 3D layout positions based on their location
    /// Only includes yards with valid locations, one per location
    /// </summary>
    private List<StorageAreaLayout3DDTO> MapStorageAreasTo3DLayout(IEnumerable<Application.DTO.StorageArea.StorageAreaDTO> storageAreas)
    {
        var layout3D = new List<StorageAreaLayout3DDTO>();

        // Yard configuration
        const double yardWidth = 50.0;
        const double yardDepth = 60.0;
        const double yardHeight = 0.2;
        const double yardY = 1.0;
        const double yardZ = 80.0;

        // Define valid locations and their 3D X positions
        var locationMappings = new Dictionary<string, double>(StringComparer.OrdinalIgnoreCase)
        {
            { "West Storage", -165.0 },
            { "West Central Storage", -110.0 },
            { "Central West Storage", -55.0 },
            { "Central Storage", 0.0 },
            { "Central East Storage", 55.0 },
            { "East Central Storage", 110.0 },
            { "East Storage", 165.0 }
        };

        // Track which locations have been used (to avoid duplicates)
        var usedLocations = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        // Filter and map yards by location
        foreach (var area in storageAreas)
        {
            // Skip if location is not in our valid list
            if (string.IsNullOrWhiteSpace(area.Location))
                continue;

            if (!locationMappings.ContainsKey(area.Location))
            {
                _logger.LogWarning("Storage Area {AreaId} has unknown location: '{Location}'. It will not be visualized.", area.Id, area.Location);
                continue;
            }

            // Skip if we already have a yard for this location
            if (usedLocations.Contains(area.Location))
                continue;

            // Mark location as used
            usedLocations.Add(area.Location);

            // Get the X position for this location
            double posX = locationMappings[area.Location];

            layout3D.Add(new StorageAreaLayout3DDTO
            {
                Id = area.Id,
                Name = area.Name,
                Position = new Vector3DTO(posX, yardY, yardZ),
                Dimensions = new DimensionsDTO(yardWidth, yardHeight, yardDepth),
                Type = area.Type,
                
                // Storage area properties from database
                Location = area.Location,
                MaximumCapacityTEUs = area.MaximumCapacityTEUs,
                CurrentOccupancyTEUs = area.CurrentOccupancyTEUs,
                AvailableCapacityTEUs = area.AvailableCapacityTEUs,
                OccupancyPercentage = area.OccupancyPercentage,
                ServedDockIds = area.ServedDockIds ?? new List<string>(),
                DockDistances = area.DockDistances ?? new Dictionary<string, double>()
            });
        }

        return layout3D;
    }

    /// <summary>
    /// Maps warehouses (storage areas with type="Warehouse") to 3D layout positions based on their location
    /// Only includes warehouses with valid locations, one per location
    /// </summary>
    private List<WarehouseLayout3DDTO> MapWarehousesTo3DLayout(IEnumerable<Application.DTO.StorageArea.StorageAreaDTO> warehouses)
    {
        var layout3D = new List<WarehouseLayout3DDTO>();

        // Warehouse configuration - positioned behind yards
        const double warehouseWidth = 200.0;
        const double warehouseHeight = 100.0;
        const double warehouseDepth = 240.0;
        const double warehouseY = 0.0;
        const double warehouseZ = 0.0; // Behind the yards (yards are at Z=80)

        // Define valid locations and their 3D positions
        var locationMappings = new Dictionary<string, double>(StringComparer.OrdinalIgnoreCase)
        {
            { "West Section", -200.0 },
            { "Northwest Section", -90.0 },
            { "Northeast Section", 10.0 },
            { "East Section", 120.0 }
        };

        // Track which locations have been used (to avoid duplicates)
        var usedLocations = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        // Filter and map warehouses by location
        foreach (var warehouse in warehouses)
        {
            // Skip if location is not in our valid list
            if (string.IsNullOrWhiteSpace(warehouse.Location))
                continue;

            if (!locationMappings.ContainsKey(warehouse.Location))
            {
                _logger.LogWarning("Warehouse {WarehouseId} has unknown location: '{Location}'. It will not be visualized.", warehouse.Id, warehouse.Location);
                continue;
            }

            // Skip if we already have a warehouse for this location
            if (usedLocations.Contains(warehouse.Location))
                continue;

            // Mark location as used
            usedLocations.Add(warehouse.Location);

            // Get the X position for this location
            double posX = locationMappings[warehouse.Location];

            layout3D.Add(new WarehouseLayout3DDTO
            {
                Id = warehouse.Id,
                Name = warehouse.Name,
                Position = new Vector3DTO(posX, warehouseY, warehouseZ),
                Dimensions = new DimensionsDTO(warehouseWidth, warehouseHeight, warehouseDepth),
                
                // Warehouse properties from database (same as storage area)
                Location = warehouse.Location,
                MaximumCapacityTEUs = warehouse.MaximumCapacityTEUs,
                CurrentOccupancyTEUs = warehouse.CurrentOccupancyTEUs,
                AvailableCapacityTEUs = warehouse.AvailableCapacityTEUs,
                OccupancyPercentage = warehouse.OccupancyPercentage,
                ServedDockIds = warehouse.ServedDockIds ?? new List<string>(),
                DockDistances = warehouse.DockDistances ?? new Dictionary<string, double>()
            });
        }

        return layout3D;
    }
}
