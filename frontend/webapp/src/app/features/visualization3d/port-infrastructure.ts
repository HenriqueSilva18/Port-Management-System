import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DockLayoutDto, StorageAreaLayoutDto, WarehouseLayoutDto } from './models/port-layout.interface';

/**
 * Dock data interface - represents dock information from the API
 */
export interface DockData {
  id: string;
  name: string;
  // Add other dock properties as needed from the API
}

/**
 * Container yard data interface - represents yard information
 */
export interface ContainerYardData {
  id: string;
  name: string;
  capacity?: number;
  // Add other yard properties as needed
}

/**
 * Warehouse data interface - represents warehouse information
 */
export interface WarehouseData {
  id: string;
  name: string;
  capacity?: number;
  // Add other warehouse properties as needed
}

/**
 * PortInfrastructure class manages 3D representations of port structures
 * (docks, container yards, and warehouses).
 * 
 * Based on Basic_Thumb_Raiser pattern where each major 3D element is a separate class
 * that encapsulates its own Three.js objects and logic.
 * 
 * Requirements: 2.1 - Retrieve and render port layout data
 */
export class PortInfrastructure {
  // Main group containing all infrastructure objects
  public object: THREE.Group;

  // Maps to store infrastructure objects by ID for easy access
  public docks: Map<string, THREE.Group>;
  public containerYards: Map<string, THREE.Group>;
  public warehouses: Map<string, THREE.Group>;

  // Layout data
  private dockLayouts: Map<string, DockLayoutDto>;
  private storageAreaLayouts: Map<string, StorageAreaLayoutDto>;
  private warehouseLayouts: Map<string, WarehouseLayoutDto>;

  /**
   * Creates a new PortInfrastructure instance
   * @param dockLayoutData - Array of dock layout configurations
   * @param storageAreaLayoutData - Array of storage area layout configurations
   * @param warehouseLayoutData - Array of warehouse layout configurations
   */
  constructor(
    dockLayoutData: DockLayoutDto[] = [],
    storageAreaLayoutData: StorageAreaLayoutDto[] = [],
    warehouseLayoutData: WarehouseLayoutDto[] = []
  ) {
    // Initialize the main group to hold all infrastructure objects
    this.object = new THREE.Group();
    this.object.name = 'PortInfrastructure';

    // Initialize maps for storing 3D objects
    this.docks = new Map<string, THREE.Group>();
    this.containerYards = new Map<string, THREE.Group>();
    this.warehouses = new Map<string, THREE.Group>();

    // Initialize layout data maps
    this.dockLayouts = new Map<string, DockLayoutDto>();
    this.storageAreaLayouts = new Map<string, StorageAreaLayoutDto>();
    this.warehouseLayouts = new Map<string, WarehouseLayoutDto>();

    // Store layout data in maps for easy lookup
    dockLayoutData.forEach(layout => {
      this.dockLayouts.set(layout.id, layout);
    });

    storageAreaLayoutData.forEach(layout => {
      this.storageAreaLayouts.set(layout.id, layout);
    });

    warehouseLayoutData.forEach(layout => {
      this.warehouseLayouts.set(layout.id, layout);
    });
  }

  /**
   * Gets the layout data for a specific dock
   * @param dockId - The dock ID
   * @returns The dock layout data or undefined if not found
   */
  getDockLayout(dockId: string): DockLayoutDto | undefined {
    return this.dockLayouts.get(dockId);
  }

  /**
   * Gets the layout data for a specific storage area
   * @param areaId - The storage area ID
   * @returns The storage area layout data or undefined if not found
   */
  getStorageAreaLayout(areaId: string): StorageAreaLayoutDto | undefined {
    return this.storageAreaLayouts.get(areaId);
  }

  /**
   * Gets the layout data for a specific warehouse
   * @param warehouseId - The warehouse ID
   * @returns The warehouse layout data or undefined if not found
   */
  getWarehouseLayout(warehouseId: string): WarehouseLayoutDto | undefined {
    return this.warehouseLayouts.get(warehouseId);
  }

  /**
   * Gets a dock 3D object by ID
   * @param dockId - The dock ID
   * @returns The dock 3D group or undefined if not found
   */
  getDock(dockId: string): THREE.Group | undefined {
    return this.docks.get(dockId);
  }

  /**
   * Gets a container yard 3D object by ID
   * @param yardId - The yard ID
   * @returns The yard 3D group or undefined if not found
   */
  getContainerYard(yardId: string): THREE.Group | undefined {
    return this.containerYards.get(yardId);
  }

  /**
   * Gets a warehouse 3D object by ID
   * @param warehouseId - The warehouse ID
   * @returns The warehouse 3D group or undefined if not found
   */
  getWarehouse(warehouseId: string): THREE.Group | undefined {
    return this.warehouses.get(warehouseId);
  }

  /**
   * Creates a procedural dock 3D model
   * Requirements: 2.2 - Render 3D models representing docks in their specified positions
   * 
   * @param dockData - Dock information from the API
   * @param layoutData - Layout configuration for the dock
   * @returns A Three.js Group containing the dock geometry
   */
  createDock(dockData: DockData, layoutData: DockLayoutDto): THREE.Group {
    const dockGroup = new THREE.Group();
    dockGroup.name = `Dock_${dockData.id}`;

    // Use dock dimensions from API (Length and Depth)
    // Length from API is the dock's length, Depth is the width
    const length = layoutData.length || 100;  // Use API length or default to 100
    const width = layoutData.depth || 20;     // Use API depth as width or default to 20
    const height = 1;  // Height/thickness of the platform
    
    // Apply scale from layout (for fine-tuning if needed)
    const scaledLength = length * layoutData.scale.x;
    const scaledWidth = width * layoutData.scale.z;
    const scaledHeight = height * layoutData.scale.y;

    // Create the main dock platform (rectangular surface)
    const platformGeometry = new THREE.BoxGeometry(scaledLength, scaledHeight, scaledWidth);
    const platformMaterial = new THREE.MeshStandardMaterial({
      color: 0x8B7355,  // Brown/concrete color
      roughness: 0.8,
      metalness: 0.1
    });
    const platform = new THREE.Mesh(platformGeometry, platformMaterial);
    platform.name = 'DockPlatform';
    platform.position.y = scaledHeight / 2; // Position platform so its top is at y=0 (ground level)
    // Platform is centered at origin - backend handles the offset to position it correctly
    
    platform.castShadow = true;
    platform.receiveShadow = true;
    dockGroup.add(platform);

    // Add pier support pillars beneath the platform
    const pillarRadius = 0.8;
    const pillarHeight = scaledHeight * 3;  // Pillars extend below the platform
    const pillarSegments = 8;
    const pillarGeometry = new THREE.CylinderGeometry(
      pillarRadius,
      pillarRadius,
      pillarHeight,
      pillarSegments
    );
    const pillarMaterial = new THREE.MeshStandardMaterial({
      color: 0x696969,  // Dark gray
      roughness: 0.7,
      metalness: 0.2
    });

    // Calculate number of pillars based on dock length
    const pillarSpacing = 10;  // Space between pillars
    const pillarCountLength = Math.max(2, Math.floor(scaledLength / pillarSpacing));
    const pillarCountWidth = 2;  // Two rows of pillars

    for (let i = 0; i < pillarCountLength; i++) {
      for (let j = 0; j < pillarCountWidth; j++) {
        const pillar = new THREE.Mesh(pillarGeometry, pillarMaterial);
        pillar.name = `Pillar_${i}_${j}`;
        
        // Position pillars along the length and width of the dock
        const xPos = (i / (pillarCountLength - 1) - 0.5) * (scaledLength - pillarRadius * 2);
        const yPos = -pillarHeight / 2;  // Below the platform, centered at pillar midpoint
        const zPos = (j / (pillarCountWidth - 1) - 0.5) * (scaledWidth - pillarRadius * 4);
        
        pillar.position.set(xPos, yPos, zPos);
        pillar.castShadow = true;
        pillar.receiveShadow = true;
        dockGroup.add(pillar);
      }
    }

    // Apply position from layout data
    dockGroup.position.set(
      layoutData.position.x,
      layoutData.position.y,
      layoutData.position.z
    );

    // Apply rotation from layout data (convert degrees to radians if needed)
    dockGroup.rotation.set(
      layoutData.rotation.x,
      layoutData.rotation.y,
      layoutData.rotation.z
    );

    // Add text label for the dock (using ID)
    this.createTextLabel(dockData.id, dockGroup, scaledHeight + 5);

    // Store the dock in the map
    this.docks.set(dockData.id, dockGroup);
    
    // Add to the main infrastructure group
    this.object.add(dockGroup);

    return dockGroup;
  }

  /**
   * Creates a procedural container yard 3D model
   * Requirements: 2.3 - Render 3D models representing container yards in their specified positions
   * 
   * @param yardData - Container yard information from the API
   * @param layoutData - Layout configuration for the yard
   * @returns A Three.js Group containing the yard geometry
   */
  createContainerYard(yardData: ContainerYardData, layoutData: StorageAreaLayoutDto): THREE.Group {
    const yardGroup = new THREE.Group();
    yardGroup.name = `ContainerYard_${yardData.id}`;

    // Get dimensions from layout data
    const width = layoutData.dimensions.width;
    const depth = layoutData.dimensions.depth;
    const height = 0.2; // Thin surface for the ground plane

    // Create the yard surface (flat ground plane)
    const surfaceGeometry = new THREE.BoxGeometry(width, height, depth);
    const surfaceMaterial = new THREE.MeshStandardMaterial({
      color: 0x95A5A6,  // Gray color for concrete/asphalt
      roughness: 0.9,
      metalness: 0.0
    });
    const surface = new THREE.Mesh(surfaceGeometry, surfaceMaterial);
    surface.name = 'YardSurface';
    surface.position.y = height / 2; // Position so top is at ground level
    surface.castShadow = false;
    surface.receiveShadow = true;
    yardGroup.add(surface);

    // Add grid lines using a single LineSegments object (much more lightweight)
    const gridColor = 0xFFFFFF;
    const gridOpacity = 0.3;
    
    // Container dimensions
    const containerWidth = 7;
    const containerDepth = 13;
    const slotsX = 6;
    const slotsZ = 4;
    
    // Calculate grid spacing
    const spacingX = (width - containerWidth - 1) / (slotsX - 1);
    const spacingZ = (depth - containerDepth - 1) / (slotsZ - 1);
    
    // Create line geometry for grid
    const gridPoints: THREE.Vector3[] = [];
    
    // Vertical lines (along Z axis)
    for (let x = 0; x < slotsX; x++) {
      const xPos = (x / (slotsX - 1) - 0.5) * (width - containerWidth - 1);
      
      // Top and bottom of each slot
      for (let z = 0; z < slotsZ; z++) {
        const zPos = (z / (slotsZ - 1) - 0.5) * (depth - containerDepth - 1);
        
        // Rectangle for each slot (4 lines)
        const halfW = containerWidth / 2;
        const halfD = containerDepth / 2;
        
        // Top line
        gridPoints.push(new THREE.Vector3(xPos - halfW, height + 0.1, zPos - halfD));
        gridPoints.push(new THREE.Vector3(xPos + halfW, height + 0.1, zPos - halfD));
        
        // Bottom line
        gridPoints.push(new THREE.Vector3(xPos - halfW, height + 0.1, zPos + halfD));
        gridPoints.push(new THREE.Vector3(xPos + halfW, height + 0.1, zPos + halfD));
        
        // Left line
        gridPoints.push(new THREE.Vector3(xPos - halfW, height + 0.1, zPos - halfD));
        gridPoints.push(new THREE.Vector3(xPos - halfW, height + 0.1, zPos + halfD));
        
        // Right line
        gridPoints.push(new THREE.Vector3(xPos + halfW, height + 0.1, zPos - halfD));
        gridPoints.push(new THREE.Vector3(xPos + halfW, height + 0.1, zPos + halfD));
      }
    }
    
    // Create single line segments object for all grid lines
    const gridGeometry = new THREE.BufferGeometry().setFromPoints(gridPoints);
    const gridMaterial = new THREE.LineBasicMaterial({
      color: gridColor,
      opacity: gridOpacity,
      transparent: true
    });
    const gridLines = new THREE.LineSegments(gridGeometry, gridMaterial);
    gridLines.name = 'ContainerSlots';
    yardGroup.add(gridLines);

    // Apply position from layout data
    yardGroup.position.set(
      layoutData.position.x,
      layoutData.position.y,
      layoutData.position.z
    );

    // Add text label for the yard (using ID)
    this.createTextLabel(yardData.id, yardGroup, 5);

    // Store the yard in the map
    this.containerYards.set(yardData.id, yardGroup);
    
    // Add to the main infrastructure group
    this.object.add(yardGroup);

    return yardGroup;
  }

  // Static cache for loaded warehouse model to avoid reloading
  private static warehouseModelCache: THREE.Group | null = null;
  private static warehouseModelLoading: Promise<THREE.Group> | null = null;

  /**
   * Creates a warehouse 3D model by loading a GLB file
   * Requirements: 2.4 - Render 3D models representing warehouses in their specified positions
   * 
   * @param warehouseData - Warehouse information from the API
   * @param layoutData - Layout configuration for the warehouse
   * @returns A Three.js Group containing the warehouse model
   */
  createWarehouse(warehouseData: WarehouseData, layoutData: WarehouseLayoutDto): THREE.Group {
    const warehouseGroup = new THREE.Group();
    warehouseGroup.name = `Warehouse_${warehouseData.id}`;

    // Use cached model if available, otherwise load it
    if (PortInfrastructure.warehouseModelCache) {
      // Clone the cached model for this instance
      const model = PortInfrastructure.warehouseModelCache.clone();
      this.setupWarehouseModel(model, warehouseGroup, layoutData, warehouseData);
    } else if (PortInfrastructure.warehouseModelLoading) {
      // Model is currently loading, wait for it
      PortInfrastructure.warehouseModelLoading.then((cachedModel) => {
        const model = cachedModel.clone();
        this.setupWarehouseModel(model, warehouseGroup, layoutData, warehouseData);
      });
    } else {
      // Load the model for the first time
      PortInfrastructure.warehouseModelLoading = new Promise((resolve, reject) => {
        const loader = new GLTFLoader();
        loader.load(
          'assets/models/warehouse.glb',
          (gltf) => {
            const originalModel = gltf.scene;
            console.log(`✓ Warehouse model loaded and cached`);
            
            // Cache the original model
            PortInfrastructure.warehouseModelCache = originalModel;
            PortInfrastructure.warehouseModelLoading = null;
            
            // Use a clone for this instance
            const model = originalModel.clone();
            this.setupWarehouseModel(model, warehouseGroup, layoutData, warehouseData);
            
            resolve(originalModel);
          },
          undefined,
          (error) => {
            console.error(`Error loading warehouse model:`, error);
            PortInfrastructure.warehouseModelLoading = null;
            this.createFallbackWarehouse(warehouseGroup, layoutData, warehouseData);
            reject(error);
          }
        );
      });
    }

    // Apply position from layout data
    warehouseGroup.position.set(
      layoutData.position.x,
      layoutData.position.y,
      layoutData.position.z
    );

    // Store the warehouse in the map
    this.warehouses.set(warehouseData.id, warehouseGroup);
    
    // Add to the main infrastructure group
    this.object.add(warehouseGroup);

    return warehouseGroup;
  }

  /**
   * Sets up a warehouse model with proper scaling, materials, and labels
   * @param model - The loaded 3D model
   * @param warehouseGroup - The group to add the model to
   * @param layoutData - Layout configuration
   * @param warehouseData - Warehouse data
   */
  private setupWarehouseModel(model: THREE.Group, warehouseGroup: THREE.Group, layoutData: WarehouseLayoutDto, warehouseData: WarehouseData): void {
    model.name = 'WarehouseModel';

    // Calculate scale based on layout dimensions
    const box = new THREE.Box3().setFromObject(model);
    const modelSize = new THREE.Vector3();
    box.getSize(modelSize);

    // Calculate scale factors to match desired dimensions
    const scaleX = layoutData.dimensions.width / modelSize.x;
    const scaleY = layoutData.dimensions.height / modelSize.y;
    const scaleZ = layoutData.dimensions.depth / modelSize.z;

    // Apply uniform scale (use the smallest to maintain proportions)
    const uniformScale = Math.min(scaleX, scaleY, scaleZ);
    model.scale.set(uniformScale, uniformScale, uniformScale);

    // Enable shadows and optimize materials for faster rendering
    model.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        
        // Optimize materials
        if (child.material) {
          const materials = Array.isArray(child.material) ? child.material : [child.material];
          
          materials.forEach((mat) => {
            // Set basic PBR properties for realistic rendering
            if (mat instanceof THREE.MeshStandardMaterial) {
              // Force low metalness to ensure textures are visible without envMap
              mat.metalness = 0.1;
              mat.roughness = 0.8;
              
              // Optimize texture settings
              if (mat.map) {
                mat.map.colorSpace = 'srgb';
                mat.map.generateMipmaps = true; // Enable mipmaps for better performance
              }
            }
          });
        }
      }
    });

    // Add the model to the warehouse group
    warehouseGroup.add(model);

    // Add text label for the warehouse
    this.createTextLabel(warehouseData.id, warehouseGroup, layoutData.dimensions.height * 0.3, layoutData.dimensions.width * 0.21);
  }

  /**
   * Legacy method kept for backward compatibility - now uses caching
   * @deprecated Use the new caching implementation instead
   */
  private loadWarehouseModelLegacy(warehouseData: WarehouseData, layoutData: WarehouseLayoutDto, warehouseGroup: THREE.Group): void {
    // Load the warehouse GLB model
    const loader = new GLTFLoader();
    loader.load(
      'assets/models/warehouse.glb',
      (gltf) => {
        // This legacy method is no longer used
      }
    );
  }

  /**
   * Creates a simple fallback warehouse if the GLB model fails to load
   * @param warehouseGroup - The group to add the fallback geometry to
   * @param layoutData - Layout configuration for dimensions
   * @param warehouseData - Warehouse data including ID
   */
  private createFallbackWarehouse(warehouseGroup: THREE.Group, layoutData: WarehouseLayoutDto, warehouseData: WarehouseData): void {
    const width = layoutData.dimensions.width;
    const height = layoutData.dimensions.height;
    const depth = layoutData.dimensions.depth;

    // Create a simple box as fallback
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const material = new THREE.MeshStandardMaterial({
      color: 0xBDC3C7,
      roughness: 0.7,
      metalness: 0.2
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'FallbackWarehouse';
    mesh.position.y = height / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    warehouseGroup.add(mesh);

    // Add text label for fallback warehouse (using ID)
    this.createTextLabel(warehouseData.id, warehouseGroup, height * 0.3, width * 0.15);
  }

  /**
   * Creates a 3D text label using a canvas texture
   * @param text - The text to display
   * @param parent - The parent group to add the label to
   * @param height - Height above the parent to position the label
   * @param offsetX - Horizontal offset (optional, defaults to 0)
   */
  private createTextLabel(text: string, parent: THREE.Group, height: number, offsetX: number = 0): void {
    // Create canvas for text texture
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return;

    // Set canvas size
    canvas.width = 512;
    canvas.height = 128;

    // Configure text style with better visibility
    context.fillStyle = 'rgba(0, 0, 0, 0.7)'; // Semi-transparent black background
    context.fillRect(0, 0, canvas.width, canvas.height);
    
    // Add white text
    context.font = 'bold 56px Arial';
    context.fillStyle = '#FFFFFF';
    context.strokeStyle = '#000000';
    context.lineWidth = 4;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    
    // Draw text with outline for better visibility
    context.strokeText(text, canvas.width / 2, canvas.height / 2);
    context.fillText(text, canvas.width / 2, canvas.height / 2);

    // Create texture from canvas
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;

    // Create sprite material with the texture
    const spriteMaterial = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: true,
      depthWrite: false
    });

    // Create sprite
    const sprite = new THREE.Sprite(spriteMaterial);
    sprite.scale.set(25, 6.25, 1); // Larger scale for better readability
    sprite.position.set(offsetX, height, 0); // Apply horizontal offset
    sprite.name = 'Label';

    parent.add(sprite);
  }

  /**
   * Disposes of all infrastructure objects and cleans up resources
   */
  dispose(): void {
    // Dispose of all dock objects
    this.docks.forEach(dock => {
      this.disposeGroup(dock);
    });
    this.docks.clear();

    // Dispose of all container yard objects
    this.containerYards.forEach(yard => {
      this.disposeGroup(yard);
    });
    this.containerYards.clear();

    // Dispose of all warehouse objects
    this.warehouses.forEach(warehouse => {
      this.disposeGroup(warehouse);
    });
    this.warehouses.clear();

    // Clear the main group
    this.object.clear();
  }

  /**
   * Helper method to dispose of a Three.js group and its children
   * @param group - The group to dispose
   */
  private disposeGroup(group: THREE.Group): void {
    group.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        if (object.geometry) {
          object.geometry.dispose();
        }
        if (object.material) {
          if (Array.isArray(object.material)) {
            object.material.forEach(material => material.dispose());
          } else {
            object.material.dispose();
          }
        }
      }
    });
    group.clear();
  }
}
