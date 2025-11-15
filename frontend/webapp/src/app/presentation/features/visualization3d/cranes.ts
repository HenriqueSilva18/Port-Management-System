import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { PhysicalResourceDto } from '../../../api/models/physical-resource-dto';
import { DockLayoutDto } from './models/port-layout.interface';

/**
 * Cranes class manages 3D representations of cranes in the port.
 * Based on the Vessels pattern for consistency.
 */
export class Cranes {
  // Main group containing all crane objects
  public object: THREE.Group;

  // Map to store crane objects by code for easy access
  public cranes: Map<string, THREE.Group>;

  // Map to store crane data by code
  public craneData: Map<string, PhysicalResourceDto>;

  // Map of dock layouts for positioning cranes
  private dockLayouts: Map<string, DockLayoutDto>;

  // Map of storage area layouts for positioning cranes
  private storageAreaLayouts: Map<string, any>;

  // Static cache for loaded crane model to avoid reloading
  private static craneModelCache: THREE.Group | null = null;
  private static craneModelLoading: Promise<THREE.Group> | null = null;

  /**
   * Creates a new Cranes instance
   * @param dockLayouts - Map of dock IDs to their layout data for positioning
   * @param storageAreaLayouts - Map of storage area IDs to their layout data
   */
  constructor(
    dockLayouts: Map<string, DockLayoutDto> = new Map(),
    storageAreaLayouts: Map<string, any> = new Map()
  ) {
    // Initialize the main group to hold all crane objects
    this.object = new THREE.Group();
    this.object.name = 'Cranes';

    // Initialize map for storing crane 3D objects
    this.cranes = new Map<string, THREE.Group>();

    // Initialize map for storing crane data
    this.craneData = new Map<string, PhysicalResourceDto>();

    // Store layouts for positioning
    this.dockLayouts = dockLayouts;
    this.storageAreaLayouts = storageAreaLayouts;
  }

  /**
   * Creates cranes from physical resource data
   * 
   * @param resources - Array of physical resource data (cranes)
   * @returns Number of cranes created
   */
  createCranesFromResources(resources: PhysicalResourceDto[]): number {
    console.log(`Creating cranes from ${resources.length} resources`);

    // Count cranes per dock for distribution
    const cranesPerDock = new Map<string, number>();
    resources.forEach((resource) => {
      if (resource.assignedArea) {
        cranesPerDock.set(resource.assignedArea, (cranesPerDock.get(resource.assignedArea) || 0) + 1);
      }
    });

    console.log('[CRANE] Cranes per dock/area:', Array.from(cranesPerDock.entries()));

    // Track crane index per dock for positioning
    const craneIndexPerDock = new Map<string, number>();

    // Create a crane for each resource
    let skippedCount = 0;
    resources.forEach(resource => {
      if (resource.code && resource.assignedArea) {
        const dockId = resource.assignedArea;
        const craneIndex = craneIndexPerDock.get(dockId) || 0;
        const totalCranes = cranesPerDock.get(dockId) || 1;

        craneIndexPerDock.set(dockId, craneIndex + 1);

        const crane = this.createCrane(resource, craneIndex, totalCranes);
        if (!crane) {
          skippedCount++;
        }
      } else {
        skippedCount++;
      }
    });

    if (skippedCount > 0) {
      console.log(`Skipped ${skippedCount} crane(s) due to missing data or areas`);
    }

    return this.cranes.size;
  }

  /**
   * Creates a crane 3D model by loading a GLB file
   * 
   * @param resource - Physical resource data
   * @param craneIndex - Index of this crane at the dock (0-based)
   * @param totalCranes - Total number of cranes at this dock
   * @returns A Three.js Group containing the crane geometry, or null if crane should not be created
   */
  createCrane(resource: PhysicalResourceDto, craneIndex: number, totalCranes: number): THREE.Group | null {
    // Validate: If crane has an assigned area, check if that area exists in the visualization
    if (resource.assignedArea) {
      const dockExists = this.dockLayouts.has(resource.assignedArea);
      const yardExists = this.storageAreaLayouts.has(resource.assignedArea);
      
      if (!dockExists && !yardExists) {
        console.warn(`Skipping crane ${resource.code}: assigned area "${resource.assignedArea}" not found in visualization`);
        return null;
      }
    }

    const craneGroup = new THREE.Group();
    craneGroup.name = `Crane_${resource.code}`;

    // Determine crane scale based on type
    const craneType = resource.type?.toLowerCase() || '';
    let scale = 1.0;

    if (craneType.includes('ship-to-shore') || craneType.includes('sts')) {
      scale = 1.5; // Larger for STS cranes
    } else if (craneType.includes('yard') || craneType.includes('gantry') || craneType.includes('rtg')) {
      scale = 1.0; // Standard size for yard cranes
    }

    // Use cached model if available, otherwise load it
    if (Cranes.craneModelCache) {
      // Clone the cached model for this instance
      const model = Cranes.craneModelCache.clone();
      this.setupCraneModel(model, craneGroup, resource, scale, craneIndex, totalCranes);
    } else if (Cranes.craneModelLoading) {
      // Model is currently loading, wait for it
      Cranes.craneModelLoading.then((cachedModel) => {
        const model = cachedModel.clone();
        this.setupCraneModel(model, craneGroup, resource, scale, craneIndex, totalCranes);
      });
    } else {
      // Load the model for the first time
      Cranes.craneModelLoading = new Promise((resolve, reject) => {
        const loader = new GLTFLoader();
        loader.load(
          '/assets/models/crane.glb',
          (gltf) => {
            const originalModel = gltf.scene;
            console.log(`✓ Crane model loaded and cached`);

            // Cache the original model
            Cranes.craneModelCache = originalModel;
            Cranes.craneModelLoading = null;

            // Use a clone for this instance
            const model = originalModel.clone();
            this.setupCraneModel(model, craneGroup, resource, scale, craneIndex, totalCranes);

            resolve(originalModel);
          },
          (progress) => {
            // Log loading progress
            const percent = (progress.loaded / progress.total) * 100;
            console.log(`Loading crane model: ${percent.toFixed(0)}%`);
          },
          (error: unknown) => {
            console.error(`Error loading crane model from /assets/models/crane.glb:`, error);
            if (error instanceof Error) {
              console.error('Error details:', error.message);
            }
            Cranes.craneModelLoading = null;
            this.createFallbackCrane(craneGroup, resource, craneIndex, totalCranes);
            reject(error);
          }
        );
      });
    }

    // Store the crane and data in the maps
    if (resource.code) {
      this.cranes.set(resource.code, craneGroup);
      this.craneData.set(resource.code, resource);
    }

    // Add to the main cranes group
    this.object.add(craneGroup);

    return craneGroup;
  }

  /**
   * Sets up a crane model with proper scaling, materials, and labels
   * @param model - The loaded 3D model
   * @param craneGroup - The group to add the model to
   * @param resource - Physical resource data
   * @param scale - Scale factor based on crane type
   * @param craneIndex - Index of this crane at the dock
   * @param totalCranes - Total number of cranes at this dock
   */
  private setupCraneModel(
    model: THREE.Group,
    craneGroup: THREE.Group,
    resource: PhysicalResourceDto,
    scale: number,
    craneIndex: number,
    totalCranes: number
  ): void {
    model.name = 'CraneModel';

    // Calculate the model's bounding box to understand its size
    const box = new THREE.Box3().setFromObject(model);
    const modelSize = new THREE.Vector3();
    box.getSize(modelSize);
    const center = new THREE.Vector3();
    box.getCenter(center);

    console.log(`Crane model original size: ${modelSize.x.toFixed(2)} x ${modelSize.y.toFixed(2)} x ${modelSize.z.toFixed(2)}`);

    // The model might need scaling - adjust to reasonable size
    // Target: approximately 30-40 units tall for STS cranes
    const targetHeight = 35;
    const currentHeight = modelSize.y;
    const baseScale = targetHeight / currentHeight;

    // Apply base scale multiplied by type scale
    const finalScale = baseScale * scale;
    model.scale.set(finalScale, finalScale, finalScale);

    console.log(`Crane scale: base=${baseScale.toFixed(3)}, type=${scale.toFixed(3)}, final=${finalScale.toFixed(3)}`);

    // Center the model at origin
    model.position.set(-center.x * finalScale, -center.y * finalScale, -center.z * finalScale);

    // Enable shadows
    model.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;

        // Optimize materials
        if (child.material) {
          const materials = Array.isArray(child.material) ? child.material : [child.material];

          materials.forEach((mat) => {
            if (mat instanceof THREE.MeshStandardMaterial) {
              mat.metalness = mat.metalness ?? 0.4;
              mat.roughness = mat.roughness ?? 0.6;

              // Optimize texture settings
              if (mat.map) {
                mat.map.generateMipmaps = true;
              }
            }
          });
        }
      }
    });

    // Add the model to the crane group
    craneGroup.add(model);

    // Position the crane
    this.positionCrane(craneGroup, resource, craneIndex, totalCranes);

    // Calculate height for label positioning after scaling
    const scaledBox = new THREE.Box3().setFromObject(model);
    const scaledSize = new THREE.Vector3();
    scaledBox.getSize(scaledSize);
    const height = scaledSize.y;

    console.log(`Crane final size after scaling: ${scaledSize.x.toFixed(2)} x ${scaledSize.y.toFixed(2)} x ${scaledSize.z.toFixed(2)}`);

    // Add text label for the crane
    const labelText = resource.code || 'Unknown';
    this.createTextLabel(labelText, craneGroup, height + 5);
  }

  /**
   * Creates a simple fallback crane if the GLB model fails to load
   * @param craneGroup - The group to add the fallback geometry to
   * @param resource - Physical resource data
   * @param craneIndex - Index of this crane at the dock
   * @param totalCranes - Total number of cranes at this dock
   */
  private createFallbackCrane(
    craneGroup: THREE.Group,
    resource: PhysicalResourceDto,
    craneIndex: number,
    totalCranes: number
  ): void {
    // Determine crane dimensions based on type
    const craneType = resource.type?.toLowerCase() || '';
    let towerHeight = 20;
    let boomLength = 30;
    let craneColor = 0xffaa00;

    if (craneType.includes('ship-to-shore') || craneType.includes('sts')) {
      towerHeight = 40;
      boomLength = 60;
      craneColor = 0xff6600;
    }

    // Create simple crane geometry
    const baseSize = 8;
    const towerRadius = 1.5;

    // Base
    const baseGeometry = new THREE.BoxGeometry(baseSize, 2, baseSize);
    const baseMaterial = new THREE.MeshStandardMaterial({
      color: 0x555555,
      roughness: 0.7,
      metalness: 0.3
    });
    const base = new THREE.Mesh(baseGeometry, baseMaterial);
    base.position.y = 1;
    base.castShadow = true;
    base.receiveShadow = true;
    craneGroup.add(base);

    // Tower
    const towerGeometry = new THREE.CylinderGeometry(towerRadius, towerRadius, towerHeight, 8);
    const towerMaterial = new THREE.MeshStandardMaterial({
      color: craneColor,
      roughness: 0.6,
      metalness: 0.4
    });
    const tower = new THREE.Mesh(towerGeometry, towerMaterial);
    tower.position.y = 2 + towerHeight / 2;
    tower.castShadow = true;
    tower.receiveShadow = true;
    craneGroup.add(tower);

    // Boom
    const boomGeometry = new THREE.BoxGeometry(boomLength, 2, 1.5);
    const boomMaterial = new THREE.MeshStandardMaterial({
      color: craneColor,
      roughness: 0.6,
      metalness: 0.4
    });
    const boom = new THREE.Mesh(boomGeometry, boomMaterial);
    boom.position.y = 2 + towerHeight;
    boom.position.x = boomLength / 2 - towerRadius;
    boom.castShadow = true;
    boom.receiveShadow = true;
    craneGroup.add(boom);

    // Position the crane
    this.positionCrane(craneGroup, resource, craneIndex, totalCranes);

    // Add text label
    const labelText = resource.code || 'Unknown';
    this.createTextLabel(labelText, craneGroup, towerHeight + 10);
  }

  /**
   * Positions a crane based on its assigned area
   * 
   * @param craneGroup - The crane group to position
   * @param resource - Physical resource data containing area assignment
   * @param craneIndex - Index of this crane at the dock (0-based)
   * @param totalCranes - Total number of cranes at this dock
   */
  private positionCrane(
    craneGroup: THREE.Group,
    resource: PhysicalResourceDto,
    craneIndex: number,
    totalCranes: number
  ): void {
    const assignedArea = resource.assignedArea;
    if (!assignedArea) {
      console.warn(`Crane ${resource.code} has no assigned area`);
      return;
    }

    // Try to match with dock
    const dockLayout = this.dockLayouts.get(assignedArea);
    if (dockLayout) {
      const dockLength = dockLayout.length || (dockLayout.scale.x * 100) || 100;
      const spacing = dockLength / (totalCranes + 1);
      const offset = spacing * (craneIndex + 1) - dockLength / 2;

      const rotationY = dockLayout.rotation.y;
      const offsetX = Math.cos(rotationY) * offset;
      const offsetZ = -Math.sin(rotationY) * offset;

      craneGroup.position.set(
        dockLayout.berthPosition.x + offsetX,
        dockLayout.berthPosition.y,
        dockLayout.berthPosition.z + offsetZ
      );

      craneGroup.rotation.set(
        dockLayout.rotation.x,
        dockLayout.rotation.y,
        dockLayout.rotation.z
      );

      console.log(`Positioned crane ${resource.code} (${craneIndex + 1}/${totalCranes}) at dock ${assignedArea}`);
      return;
    }

    // Try to match with storage area
    const storageLayout = this.storageAreaLayouts.get(assignedArea);
    if (storageLayout) {
      craneGroup.position.set(
        storageLayout.position.x,
        storageLayout.position.y,
        storageLayout.position.z
      );

      console.log(`Positioned crane ${resource.code} at yard ${assignedArea}`);
      return;
    }

    console.warn(`Could not position crane ${resource.code}: area ${assignedArea} not found`);
  }

  /**
   * Creates a 3D text label using a canvas texture
   * 
   * @param text - The text to display
   * @param parent - The parent group to add the label to
   * @param height - Height above the parent to position the label
   */
  private createTextLabel(text: string, parent: THREE.Group, height: number): void {
    // Create canvas for text texture
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return;

    // Set canvas size
    canvas.width = 512;
    canvas.height = 128;

    // Configure text style
    context.fillStyle = 'rgba(255, 170, 0, 0.9)'; // Orange background
    context.fillRect(0, 0, canvas.width, canvas.height);

    // Add text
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
    sprite.scale.set(20, 5, 1);
    sprite.position.set(0, height, 0);
    sprite.name = 'Label';

    parent.add(sprite);
  }

  /**
   * Gets a crane 3D object by code
   * 
   * @param code - The crane code
   * @returns The crane 3D group or undefined if not found
   */
  getCrane(code: string): THREE.Group | undefined {
    return this.cranes.get(code);
  }

  /**
   * Gets crane data by code
   * 
   * @param code - The crane code
   * @returns The crane data or undefined if not found
   */
  getCraneData(code: string): PhysicalResourceDto | undefined {
    return this.craneData.get(code);
  }

  /**
   * Disposes of all crane objects and cleans up resources
   */
  dispose(): void {
    // Dispose of all crane objects
    this.cranes.forEach((crane) => {
      this.disposeGroup(crane);
    });
    this.cranes.clear();

    // Clear crane data
    this.craneData.clear();

    // Clear the main group
    this.object.clear();
  }

  /**
   * Helper method to dispose of a Three.js group and its children
   * 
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
