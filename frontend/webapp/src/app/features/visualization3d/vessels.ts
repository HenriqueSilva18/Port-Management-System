import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { NotificationDto } from '../../api/models/notification-dto';
import { DockLayoutDto } from './models/port-layout.interface';

/**
 * Vessel data interface - represents vessel information from notifications
 */
export interface VesselData {
  notification: NotificationDto;
  vesselIMO?: string;
  assignedDock?: string;
}

/**
 * Vessels class manages 3D representations of vessels (ships) in the port.
 * Based on Basic_Thumb_Raiser pattern where each major 3D element is a separate class
 * that encapsulates its own Three.js objects and logic.
 * 
 * Requirements:
 * - 3.1: Fetch vessel data from existing REST APIs
 * - 3.2: Fetch major resource data from existing REST APIs
 * - 3.3: Render vessels only from approved vessel visit notifications
 * - 3.4: Position vessel at assigned dock location when berth is assigned
 * - 3.5: Position vessel at default location when no berth is assigned
 */
export class Vessels {
  // Main group containing all vessel objects
  public object: THREE.Group;

  // Map to store vessel objects by notification ID for easy access
  public vessels: Map<string, THREE.Group>;

  // Map to store notification data by notification ID
  public vesselNotifications: Map<string, NotificationDto>;

  // Map of dock layouts for positioning vessels
  private dockLayouts: Map<string, DockLayoutDto>;

  // Default anchorage position for vessels without assigned docks
  private defaultAnchoragePosition: THREE.Vector3;

  // Static cache for loaded vessel model to avoid reloading
  private static vesselModelCache: THREE.Group | null = null;
  private static vesselModelLoading: Promise<THREE.Group> | null = null;

  /**
   * Creates a new Vessels instance
   * @param dockLayouts - Map of dock IDs to their layout data for positioning
   * @param defaultAnchoragePosition - Default position for vessels without assigned docks
   */
  constructor(
    dockLayouts: Map<string, DockLayoutDto> = new Map(),
    defaultAnchoragePosition: THREE.Vector3 = new THREE.Vector3(100, 0, 100)
  ) {
    // Initialize the main group to hold all vessel objects
    this.object = new THREE.Group();
    this.object.name = 'Vessels';

    // Initialize map for storing vessel 3D objects
    this.vessels = new Map<string, THREE.Group>();

    // Initialize map for storing notification data
    this.vesselNotifications = new Map<string, NotificationDto>();

    // Store dock layouts for positioning
    this.dockLayouts = dockLayouts;

    // Store default anchorage position
    this.defaultAnchoragePosition = defaultAnchoragePosition;
  }

  /**
   * Creates vessels from approved notifications
   * Requirements: 3.3 - Render vessels only from approved vessel visit notifications
   * 
   * @param notifications - Array of vessel visit notifications
   * @returns Number of vessels created
   */
  createVesselsFromNotifications(notifications: NotificationDto[]): number {
    // Filter to only approved notifications (status = 1 for Approved)
    const approvedNotifications = notifications.filter(
      notification => notification.status === 1 // NotificationStatus.Approved
    );

    console.log(`Creating vessels from ${approvedNotifications.length} approved notifications (out of ${notifications.length} total)`);

    // Create a vessel for each approved notification
    let skippedCount = 0;
    approvedNotifications.forEach(notification => {
      if (notification.id) {
        const vessel = this.createVessel(notification);
        if (!vessel) {
          skippedCount++;
        }
      }
    });

    if (skippedCount > 0) {
      console.log(`Skipped ${skippedCount} vessel(s) due to missing docks in visualization`);
    }

    return this.vessels.size;
  }

  /**
   * Creates a vessel 3D model by loading a GLB file
   * Requirements:
   * - 3.3: Render vessels only from approved vessel visit notifications
   * - 3.4: Position vessel at assigned dock location when berth is assigned
   * - 3.5: Position vessel at default location when no berth is assigned
   * 
   * @param notification - Vessel visit notification data
   * @returns A Three.js Group containing the vessel geometry, or null if vessel should not be created
   */
  createVessel(notification: NotificationDto): THREE.Group | null {
    // Validate: If vessel has an assigned dock, check if that dock exists in the visualization
    if (notification.assignedDock) {
      const dockExists = this.dockLayouts.has(notification.assignedDock);
      if (!dockExists) {
        console.warn(`Skipping vessel ${notification.vesselIMO || notification.id}: assigned dock "${notification.assignedDock}" not found in visualization`);
        return null;
      }
    }
    
    const vesselGroup = new THREE.Group();
    vesselGroup.name = `Vessel_${notification.id}`;

    // Determine vessel scale based on cargo volume
    // Larger cargo volume = larger vessel
    const cargoVolume = notification.cargoVolume || 1000; // Default to 1000 TEU
    const scale = Math.min(2.0, Math.max(0.5, cargoVolume / 1000)); // 0.5-2.0x scale based on cargo

    // Use cached model if available, otherwise load it
    if (Vessels.vesselModelCache) {
      // Clone the cached model for this instance
      const model = Vessels.vesselModelCache.clone();
      this.setupVesselModel(model, vesselGroup, notification, scale);
    } else if (Vessels.vesselModelLoading) {
      // Model is currently loading, wait for it
      Vessels.vesselModelLoading.then((cachedModel) => {
        const model = cachedModel.clone();
        this.setupVesselModel(model, vesselGroup, notification, scale);
      });
    } else {
      // Load the model for the first time
      Vessels.vesselModelLoading = new Promise((resolve, reject) => {
        const loader = new GLTFLoader();
        loader.load(
          '/assets/models/cargo_ship.glb',
          (gltf) => {
            const originalModel = gltf.scene;
            console.log(`✓ Vessel model loaded and cached`);
            
            // Cache the original model
            Vessels.vesselModelCache = originalModel;
            Vessels.vesselModelLoading = null;
            
            // Use a clone for this instance
            const model = originalModel.clone();
            this.setupVesselModel(model, vesselGroup, notification, scale);
            
            resolve(originalModel);
          },
          (progress) => {
            // Log loading progress
            const percent = (progress.loaded / progress.total) * 100;
            console.log(`Loading vessel model: ${percent.toFixed(0)}%`);
          },
          (error: unknown) => {
            console.error(`Error loading vessel model from /assets/models/cargo_ship.glb:`, error);
            if (error instanceof Error) {
              console.error('Error details:', error.message);
            }
            Vessels.vesselModelLoading = null;
            this.createFallbackVessel(vesselGroup, notification);
            reject(error);
          }
        );
      });
    }

    // Store the vessel and notification data in the maps
    if (notification.id) {
      this.vessels.set(notification.id, vesselGroup);
      this.vesselNotifications.set(notification.id, notification);
    }

    // Add to the main vessels group
    this.object.add(vesselGroup);

    return vesselGroup;
  }

  /**
   * Sets up a vessel model with proper scaling, materials, and labels
   * @param model - The loaded 3D model
   * @param vesselGroup - The group to add the model to
   * @param notification - Vessel notification data
   * @param scale - Scale factor based on cargo volume
   */
  private setupVesselModel(model: THREE.Group, vesselGroup: THREE.Group, notification: NotificationDto, scale: number): void {
    model.name = 'VesselModel';

    // Calculate the model's bounding box to understand its size
    const box = new THREE.Box3().setFromObject(model);
    const modelSize = new THREE.Vector3();
    box.getSize(modelSize);
    const center = new THREE.Vector3();
    box.getCenter(center);

    console.log(`Vessel model original size: ${modelSize.x.toFixed(2)} x ${modelSize.y.toFixed(2)} x ${modelSize.z.toFixed(2)}`);
    console.log(`Vessel model center: ${center.x.toFixed(2)}, ${center.y.toFixed(2)}, ${center.z.toFixed(2)}`);

    // The model might be very small or very large - let's scale it to a reasonable size
    // Target size: approximately 100-150 units long (typical cargo ship)
    const targetLength = 220; // Target length in scene units
    const currentLength = Math.max(modelSize.x, modelSize.y, modelSize.z);
    const baseScale = targetLength / currentLength;
    
    // Apply base scale multiplied by cargo volume scale
    const finalScale = baseScale * scale;
    model.scale.set(finalScale, finalScale, finalScale);

    console.log(`Vessel scale: base=${baseScale.toFixed(3)}, cargo=${scale.toFixed(3)}, final=${finalScale.toFixed(3)}`);

    // Center the model at origin (so it rotates around its center)
    model.position.set(-center.x * finalScale, -center.y * finalScale, -center.z * finalScale);

    // Enable shadows and optimize materials
    model.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        
        // Optimize materials
        if (child.material) {
          const materials = Array.isArray(child.material) ? child.material : [child.material];
          
          materials.forEach((mat) => {
            if (mat instanceof THREE.MeshStandardMaterial) {
              mat.metalness = mat.metalness ?? 0.3;
              mat.roughness = mat.roughness ?? 0.7;
              
              // Optimize texture settings
              if (mat.map) {
                mat.map.generateMipmaps = true;
              }
            }
          });
        }
      }
    });

    // Add the model to the vessel group
    vesselGroup.add(model);

    // Position the vessel based on assigned dock or default anchorage
    this.positionVessel(vesselGroup, notification);

    // Calculate height for label positioning after scaling
    const scaledBox = new THREE.Box3().setFromObject(model);
    const scaledSize = new THREE.Vector3();
    scaledBox.getSize(scaledSize);
    const height = scaledSize.y;

    console.log(`Vessel final size after scaling: ${scaledSize.x.toFixed(2)} x ${scaledSize.y.toFixed(2)} x ${scaledSize.z.toFixed(2)}`);

    // Add text label for the vessel (using IMO number)
    const labelText = notification.vesselIMO || notification.id || 'Unknown';
    this.createTextLabel(labelText, vesselGroup, height + 5);
  }

  /**
   * Creates a simple fallback vessel if the GLB model fails to load
   * @param vesselGroup - The group to add the fallback geometry to
   * @param notification - Vessel notification data
   */
  private createFallbackVessel(vesselGroup: THREE.Group, notification: NotificationDto): void {
    // Determine vessel dimensions based on cargo volume
    const cargoVolume = notification.cargoVolume || 1000;
    const length = Math.min(200, Math.max(50, cargoVolume / 10));
    const width = length / 6;
    const height = width * 0.8;

    // Create a simple box as fallback
    const geometry = new THREE.BoxGeometry(length, height, width);
    const material = new THREE.MeshStandardMaterial({
      color: 0x2C3E50,
      roughness: 0.6,
      metalness: 0.4
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'FallbackVessel';
    mesh.position.y = height / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    vesselGroup.add(mesh);

    // Position the vessel
    this.positionVessel(vesselGroup, notification);

    // Add text label
    const labelText = notification.vesselIMO || notification.id || 'Unknown';
    this.createTextLabel(labelText, vesselGroup, height + 10);
  }

  /**
   * Positions a vessel based on its assigned dock or default anchorage
   * Requirements:
   * - 3.4: Position vessel at assigned dock location when berth is assigned
   * - 3.5: Position vessel at default location when no berth is assigned
   * 
   * @param vesselGroup - The vessel group to position
   * @param notification - Vessel notification data containing dock assignment
   */
  private positionVessel(vesselGroup: THREE.Group, notification: NotificationDto): void {
    if (notification.assignedDock) {
      // Vessel has an assigned dock - position at the dock
      const dockLayout = this.dockLayouts.get(notification.assignedDock);
      
      if (dockLayout) {
        // Check if berth position is explicitly set and different from dock position
        const hasBerthPosition = dockLayout.berthPosition && 
          (dockLayout.berthPosition.x !== dockLayout.position.x ||
           dockLayout.berthPosition.y !== dockLayout.position.y ||
           dockLayout.berthPosition.z !== dockLayout.position.z);
        
        if (hasBerthPosition) {
          // DOCK-SPECIFIC ADJUSTMENTS: Different offsets for different docks
          let adjustX = 0;
          let adjustY = 7;  // Keep vessels at water level
          let adjustZ = 0;
          
          // Get dock name/ID to determine which adjustment to use
          const dockId = notification.assignedDock || '';
          const dockName = dockLayout.name || '';
          
          // Check if this is a West dock (adjust based on your dock naming)
          if (dockName.toLowerCase().includes('west') || dockId.toLowerCase().includes('west')) {
            // West docks adjustment
            adjustX = -25;
            adjustY = 7;
            adjustZ = 0;
          } else if (dockName.toLowerCase().includes('east') || dockId.toLowerCase().includes('east')) {
            // East docks adjustment (change these values)
            adjustX = 30;
            adjustY = 7;
            adjustZ = 0;
          } else if (dockName.toLowerCase().includes('north') || dockId.toLowerCase().includes('north')) {
            // North docks adjustment (change these values)
            adjustX = 0;
            adjustY = 7;
            adjustZ = -30;
          } else if (dockName.toLowerCase().includes('south') || dockId.toLowerCase().includes('south')) {
            // South docks adjustment (change these values)
            adjustX = 0;
            adjustY = 7;
            adjustZ = 20;
          } else {
            // Default adjustment for other docks
            adjustX = 0;
            adjustY = 7;
            adjustZ = 0;
          }
          
          vesselGroup.position.set(
            dockLayout.berthPosition.x + adjustX,
            dockLayout.berthPosition.y + adjustY,
            dockLayout.berthPosition.z + adjustZ
          );
          console.log(`Positioned vessel ${notification.vesselIMO} at dock ${notification.assignedDock} (${dockName}) berth (adjusted): X=${adjustX}, Y=${adjustY}, Z=${adjustZ} -> (${vesselGroup.position.x.toFixed(1)}, ${vesselGroup.position.y.toFixed(1)}, ${vesselGroup.position.z.toFixed(1)})`);
        } else {
          // Calculate berth position based on dock rotation
          // Vessels should be positioned alongside the dock (perpendicular to dock length)
          const offsetDistance = 30; // Distance from dock center to berth (adjust as needed)
          
          // Calculate offset based on dock's Y rotation (heading)
          const yRotation = dockLayout.rotation.y;
          
          // Perpendicular offset (90 degrees to the dock's orientation)
          const offsetX = Math.cos(yRotation + Math.PI / 2) * offsetDistance;
          const offsetZ = Math.sin(yRotation + Math.PI / 2) * offsetDistance;
          
          vesselGroup.position.set(
            dockLayout.position.x + offsetX,
            dockLayout.position.y,
            dockLayout.position.z + offsetZ
          );
          console.log(`Positioned vessel ${notification.vesselIMO} at dock ${notification.assignedDock} (calculated berth): (${vesselGroup.position.x.toFixed(1)}, ${vesselGroup.position.y.toFixed(1)}, ${vesselGroup.position.z.toFixed(1)})`);
        }
        
        // Rotate vessel to align with dock orientation
        vesselGroup.rotation.set(
          dockLayout.rotation.x,
          dockLayout.rotation.y,
          dockLayout.rotation.z
        );
      } else {
        // Dock layout not found - use default anchorage
        console.warn(`Dock layout not found for dock ${notification.assignedDock}, using default anchorage`);
        vesselGroup.position.copy(this.defaultAnchoragePosition);
      }
    } else {
      // No assigned dock - position at default anchorage
      vesselGroup.position.copy(this.defaultAnchoragePosition);
      console.log(`Positioned vessel ${notification.vesselIMO} at default anchorage: (${this.defaultAnchoragePosition.x}, ${this.defaultAnchoragePosition.y}, ${this.defaultAnchoragePosition.z})`);
    }
  }

  /**
   * Updates the position of a vessel (e.g., when dock assignment changes)
   * 
   * @param notificationId - The notification ID of the vessel to update
   * @param notification - Updated notification data
   */
  updateVesselPosition(notificationId: string, notification: NotificationDto): void {
    const vesselGroup = this.vessels.get(notificationId);
    if (vesselGroup) {
      this.positionVessel(vesselGroup, notification);
    }
  }

  /**
   * Gets a vessel 3D object by notification ID
   * 
   * @param notificationId - The notification ID
   * @returns The vessel 3D group or undefined if not found
   */
  getVessel(notificationId: string): THREE.Group | undefined {
    return this.vessels.get(notificationId);
  }

  /**
   * Gets notification data for a vessel by notification ID
   * 
   * @param notificationId - The notification ID
   * @returns The notification data or undefined if not found
   */
  getVesselNotification(notificationId: string): NotificationDto | undefined {
    return this.vesselNotifications.get(notificationId);
  }

  /**
   * Removes a vessel from the scene
   * 
   * @param notificationId - The notification ID of the vessel to remove
   */
  removeVessel(notificationId: string): void {
    const vesselGroup = this.vessels.get(notificationId);
    if (vesselGroup) {
      this.object.remove(vesselGroup);
      this.disposeGroup(vesselGroup);
      this.vessels.delete(notificationId);
    }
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
    sprite.position.set(0, height, 0);
    sprite.name = 'Label';

    parent.add(sprite);
  }

  /**
   * Disposes of all vessel objects and cleans up resources
   */
  dispose(): void {
    // Dispose of all vessel objects
    this.vessels.forEach(vessel => {
      this.disposeGroup(vessel);
    });
    this.vessels.clear();

    // Clear notification data
    this.vesselNotifications.clear();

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
