import { AfterViewInit, Component, ElementRef, HostListener, OnDestroy, ViewChild, inject } from '@angular/core';
import * as THREE from 'three';
import { SceneManager } from '../scene-manager';
import { Camera } from '../camera';
import Lights from '../lights';
import Ocean from '../ocean';
import { UIControls } from '../ui-controls';
import { PortInfrastructure } from '../port-infrastructure';
import { InfoPanelComponent, InfoPanelData } from '../info-panel/info-panel.component';
import { ObjectPickerService } from '../services/object-picker.service';
import { VisualizationApiService } from '../services/visualization-api.service';

@Component({
  selector: 'app-port-scene',
  standalone: true,
  imports: [InfoPanelComponent],
  templateUrl: './port-scene.html',
  styleUrls: ['./port-scene.scss']
})
export class PortSceneComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvasRef') private canvasRef!: ElementRef<HTMLCanvasElement>;

  private sceneManager!: SceneManager;
  private camera!: Camera;
  private lights!: Lights;
  private ocean!: Ocean;
  private clock: THREE.Clock = new THREE.Clock();
  private uiControls!: UIControls;
  private portInfrastructure!: PortInfrastructure;
  private objectPicker = inject(ObjectPickerService);
  private visualizationApi = inject(VisualizationApiService);

  // Info panel state
  selectedObjectInfo: InfoPanelData | null = null;
  
  // Click detection (to distinguish from drag)
  private mouseDownPos = { x: 0, y: 0 };
  private mouseDownTime = 0;
  
  // Selection highlight
  private selectedObject: THREE.Group | null = null;
  private outlinePass: any = null;

  ngAfterViewInit(): void {
    this.initScene();
    this.startAnimation();
  }

  ngOnDestroy(): void {
    // Clean up resources when component is destroyed
    if (this.uiControls) {
      this.uiControls.dispose();
    }
    if (this.camera) {
      this.camera.dispose();
    }
    if (this.sceneManager) {
      this.sceneManager.dispose();
    }
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    if (!this.canvasRef || !this.sceneManager || !this.camera) {
      return;
    }

    const canvas = this.canvasRef.nativeElement;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    // Update camera window size
    this.camera.updateWindowSize(width, height);

    // Update renderer size
    this.sceneManager.resize(width, height, this.camera.object);
  }

  private initScene(): void {
    const canvas = this.canvasRef.nativeElement;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    // Initialize SceneManager with shadow support
    this.sceneManager = new SceneManager();
    this.sceneManager.initialize(canvas, true);

    // Set up camera with mouse controls
    // Adjusted for medium port area (500x500) with warehouses and infrastructure
    this.camera = new Camera(
      {
        target: new THREE.Vector3(0, 30, 0), // Look at center, moderate height
        initialDistance: 500, // Good distance to see 2x port
        distanceMin: 30,
        distanceMax: 1200,
        initialFov: 45,
        near: 0.1,
        far: 3000
      },
      width,
      height
    );

    // Setup OrbitControls for mouse interaction
    this.camera.setupControls(canvas);
    
    // Prevent camera from going below water level
    // maxPolarAngle controls vertical rotation (0 = top, PI = bottom)
    // Setting to ~80 degrees (1.4 radians) keeps camera above water
    this.camera.controls.maxPolarAngle = Math.PI / 2.3; // ~78 degrees - prevents underwater view

    // Initialize Lights class for scene illumination
    this.lights = new Lights({
      ambientLight: {
        color: 0x404040,
        intensity: 1.5
      },
      directionalLight: {
        color: 0xffffff,
        intensity: 1.0,
        position: { x: 50, y: 100, z: 50 }
      }
    });
    this.sceneManager.addObject(this.lights.object);

    // Initialize Ocean for realistic water surface
    this.ocean = new Ocean({
      size: 10000,
      waterColor: 0x001e0f,
      sunColor: 0xffffff,
      distortionScale: 3.7,
      sunDirection: { x: 0.70707, y: 0.70707, z: 0 }
    });
    this.ocean.setPosition(0, -2, 0); // Position below the port structures
    this.ocean.object.castShadow = false; // Disable ocean shadow
    this.ocean.object.receiveShadow = false;
    this.sceneManager.addObject(this.ocean.object);

    // Add ground platform to receive shadows (dock/pier surface)
    // Port ground area - extends from water level up to match dock top height
    // 2x original size (500x500) to accommodate warehouses
    const portGroundSize = 500;
    const oceanLevel = -2;
    const dockHeight = 0; // Dock group Y position (from test file)
    const dockPlatformHeight = 1; // Dock platform thickness
    const dockPlatformLocalY = dockPlatformHeight / 2; // Platform position within dock group (0.5)
    const dockTopWorldY = dockHeight + dockPlatformLocalY; // Dock top in world space = 0.5
    
    // Ground box: we want bottom at oceanLevel and top at dockTopWorldY
    const portGroundHeight = dockTopWorldY + 0.5 - oceanLevel;
    const groundGeometry = new THREE.BoxGeometry(portGroundSize, portGroundHeight, portGroundSize);
    const groundMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x808080,
      roughness: 0.8
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    // BoxGeometry is centered, so position at midpoint: bottom + height/2
    ground.position.y = oceanLevel + portGroundHeight / 2; // -2 + 1.25 = -0.75
    ground.castShadow = false; // Disable shadow casting from ground
    ground.receiveShadow = false; // Disable receiving shadows to prevent shadow artifacts
    this.sceneManager.addObject(ground);

    // Load port layout from API
    this.loadPortLayoutFromAPI();

    // Initialize UI Controls
    this.initializeUIControls();
  }

  /**
   * Load port layout data from backend API
   */
  private loadPortLayoutFromAPI(): void {
    this.visualizationApi.getPortLayout3D().subscribe({
      next: (layout) => {
        console.log('Port layout loaded from API:', layout);
        console.log(`  - Docks: ${layout.docks?.length || 0}`);
        console.log(`  - Storage Areas: ${layout.storageAreas?.length || 0}`);
        console.log(`  - Warehouses: ${layout.warehouses?.length || 0}`);
        
        // Create PortInfrastructure instance with API data
        // Note: The API DTOs already include the 'name' field, so we can use them directly
        // Type assertion needed until API models are regenerated with new properties
        this.portInfrastructure = new PortInfrastructure(
          layout.docks as any || [],
          layout.storageAreas || [],
          layout.warehouses || []
        );

        // Create docks from API data
        if (layout.docks && layout.docks.length > 0) {
          console.log('\n=== Creating Docks from API Data ===');
          layout.docks.forEach(dockLayout => {
            console.log(`Creating dock: ${dockLayout.name} (${dockLayout.id})`);
            console.log(`  Position: (${dockLayout.position.x}, ${dockLayout.position.y}, ${dockLayout.position.z})`);
            console.log(`  Rotation: (${dockLayout.rotation.x}, ${dockLayout.rotation.y}, ${dockLayout.rotation.z})`);
            console.log(`  Scale: (${dockLayout.scale.x}, ${dockLayout.scale.y}, ${dockLayout.scale.z})`);
            
            // The API DTO already contains both data and layout info
            // Type assertion needed until API models are regenerated
            this.portInfrastructure.createDock(
              { id: dockLayout.id, name: dockLayout.name },
              dockLayout as any
            );
          });
          console.log(`✓ Created ${this.portInfrastructure.docks.size} docks`);
        } else {
          console.warn('No docks found in API response');
        }

        // Create container yards from API data
        if (layout.storageAreas && layout.storageAreas.length > 0) {
          console.log('\n=== Creating Container Yards from API Data ===');
          layout.storageAreas.forEach(yardLayout => {
            console.log(`Creating yard: ${yardLayout.name} (${yardLayout.id})`);
            console.log(`  Position: (${yardLayout.position.x}, ${yardLayout.position.y}, ${yardLayout.position.z})`);
            console.log(`  Dimensions: ${yardLayout.dimensions.width}x${yardLayout.dimensions.height}x${yardLayout.dimensions.depth}`);
            
            this.portInfrastructure.createContainerYard(
              { id: yardLayout.id, name: yardLayout.name },
              yardLayout
            );
          });
          console.log(`✓ Created ${this.portInfrastructure.containerYards.size} container yards`);
        } else {
          console.warn('No storage areas found in API response');
        }

        // Create warehouses from API data
        if (layout.warehouses && layout.warehouses.length > 0) {
          console.log('\n=== Creating Warehouses from API Data ===');
          layout.warehouses.forEach(warehouseLayout => {
            console.log(`Creating warehouse: ${warehouseLayout.name} (${warehouseLayout.id})`);
            console.log(`  Position: (${warehouseLayout.position.x}, ${warehouseLayout.position.y}, ${warehouseLayout.position.z})`);
            console.log(`  Dimensions: ${warehouseLayout.dimensions.width}x${warehouseLayout.dimensions.height}x${warehouseLayout.dimensions.depth}`);
            
            this.portInfrastructure.createWarehouse(
              { id: warehouseLayout.id, name: warehouseLayout.name },
              warehouseLayout
            );
          });
          console.log(`✓ Created ${this.portInfrastructure.warehouses.size} warehouses`);
        } else {
          console.warn('No warehouses found in API response');
        }

        // Add the infrastructure to the scene
        this.sceneManager.addObject(this.portInfrastructure.object);
        console.log('\n✓ Port infrastructure added to scene');

        // Register clickable objects after infrastructure is loaded
        this.registerClickableObjects();
      },
      error: (error) => {
        console.error('Failed to load port layout from API:', error);
        console.error('Error details:', error.message || error);
        
        // Create empty infrastructure to prevent errors
        this.portInfrastructure = new PortInfrastructure([], [], []);
        this.sceneManager.addObject(this.portInfrastructure.object);
        
        console.log('Created empty port infrastructure due to API error');
      }
    });
  }

  /**
   * Refresh the port layout by reloading data from the API
   */
  refreshLayout(): void {
    console.log('Refreshing port layout...');
    
    // Clear existing infrastructure
    if (this.portInfrastructure) {
      this.sceneManager.scene.remove(this.portInfrastructure.object);
      this.portInfrastructure.dispose();
    }

    // Clear registered clickable objects
    this.objectPicker.clearObjects();

    // Close info panel if open
    this.closeInfoPanel();

    // Reload layout from API
    this.loadPortLayoutFromAPI();
  }

  private initializeUIControls(): void {
    const container = this.canvasRef.nativeElement.parentElement!;
    this.uiControls = new UIControls(container, {
      showStats: true,      // Show FPS counter only
      showControls: false,  // No control panel
      showInfo: false       // No info panel
    });
    // No callbacks needed - no controls
  }

  private startAnimation(): void {
    // Start animation loop with update callback
    this.sceneManager.startAnimationLoop(this.camera.object, () => {
      const delta = this.clock.getDelta();

      // Update camera controls (required for damping)
      this.camera.update();

      // Update ocean animation
      if (this.ocean) {
        this.ocean.update(delta);
      }

      // Update UI controls (FPS counter)
      if (this.uiControls) {
        this.uiControls.update();
        
        // Update scene info every 60 frames (~1 second at 60fps)
        if (Math.floor(this.clock.elapsedTime * 60) % 60 === 0) {
          this.uiControls.updateSceneInfo(this.sceneManager.scene, this.sceneManager.renderer);
        }
      }
    });
    
    // Note: registerClickableObjects() is now called after API data loads in loadPortLayoutFromAPI()
  }

  /**
   * Register all infrastructure objects as clickable
   */
  private registerClickableObjects(): void {
    let totalRegistered = 0;

    // Register docks
    this.portInfrastructure.docks.forEach((dockMesh: THREE.Group, dockId: string) => {
      const dockData = this.portInfrastructure.getDockLayout(dockId);
      this.objectPicker.registerObject({
        type: 'dock',
        id: dockId,
        name: dockMesh.name,
        mesh: dockMesh,
        data: dockData
      });
      totalRegistered++;
    });

    // Register container yards
    this.portInfrastructure.containerYards.forEach((yardMesh: THREE.Group, yardId: string) => {
      const yardData = this.portInfrastructure.getStorageAreaLayout(yardId);
      this.objectPicker.registerObject({
        type: 'yard',
        id: yardId,
        name: yardMesh.name,
        mesh: yardMesh,
        data: yardData
      });
      totalRegistered++;
    });

    // Register warehouses
    this.portInfrastructure.warehouses.forEach((warehouseMesh: THREE.Group, warehouseId: string) => {
      const warehouseData = this.portInfrastructure.getWarehouseLayout(warehouseId);
      this.objectPicker.registerObject({
        type: 'warehouse',
        id: warehouseId,
        name: warehouseMesh.name,
        mesh: warehouseMesh,
        data: warehouseData
      });
      totalRegistered++;
    });

    console.log(`✓ Registered ${totalRegistered} clickable objects (${this.portInfrastructure.docks.size} docks, ${this.portInfrastructure.containerYards.size} yards, ${this.portInfrastructure.warehouses.size} warehouses)`);
  }

  /**
   * Handle mouse down event
   */
  onMouseDown(event: MouseEvent): void {
    this.mouseDownPos = { x: event.clientX, y: event.clientY };
    this.mouseDownTime = Date.now();
  }

  /**
   * Handle mouse up event (detect click vs drag)
   */
  onMouseUp(event: MouseEvent): void {
    const timeDiff = Date.now() - this.mouseDownTime;
    const distX = Math.abs(event.clientX - this.mouseDownPos.x);
    const distY = Math.abs(event.clientY - this.mouseDownPos.y);
    const distance = Math.sqrt(distX * distX + distY * distY);

    // Only treat as click if mouse didn't move much and was quick
    if (distance < 5 && timeDiff < 300) {
      this.handleClick(event);
    }
  }

  /**
   * Handle canvas click events
   */
  private handleClick(event: MouseEvent): void {
    console.log('Canvas clicked at:', event.clientX, event.clientY);
    
    const canvas = this.canvasRef.nativeElement;
    const pickedObject = this.objectPicker.pickObject(
      event.clientX,
      event.clientY,
      this.camera.object,
      canvas
    );

    console.log('Picked object:', pickedObject);

    if (pickedObject) {
      // Clear previous selection
      this.clearSelection();
      
      // Highlight the selected object
      this.highlightObject(pickedObject.mesh);
      
      // Show info panel (without name and position - those are in details)
      this.selectedObjectInfo = {
        type: pickedObject.type,
        id: pickedObject.id,
        name: '', // Don't show name in header
        position: { x: 0, y: 0, z: 0 }, // Don't show position
        details: this.getObjectDetails(pickedObject)
      };

      console.log(`Clicked on ${pickedObject.type}: ${pickedObject.name}`);
    } else {
      // Close info panel if clicking on empty space
      this.closeInfoPanel();
    }
  }

  /**
   * Get detailed information about an object
   */
  private getObjectDetails(obj: any): { [key: string]: any } {
    const details: { [key: string]: any } = {};

    if (obj.type === 'dock') {
      details['Type'] = 'Dock';
      if (obj.data) {
        // Dock properties from database
        details['Name'] = obj.data.name || 'N/A';
        details['Location'] = obj.data.location || 'N/A';
        details['Length'] = `${obj.data.length || 0}m`;
        details['Depth'] = `${obj.data.depth || 0}m`;
        details['Max Draft'] = `${obj.data.maxDraft || 0}m`;
        
        // Allowed vessel types
        if (obj.data.allowedVesselTypeNames && obj.data.allowedVesselTypeNames.length > 0) {
          details['Allowed Vessels'] = obj.data.allowedVesselTypeNames.join(', ');
        } else {
          details['Allowed Vessels'] = 'None specified';
        }
      }
    } else if (obj.type === 'yard') {
      details['Type'] = 'Container Yard';
      if (obj.data) {
        // Storage area properties from database
        details['Name'] = obj.data.name || 'N/A';
        details['Location'] = obj.data.location || 'N/A';
        details['Storage Type'] = obj.data.type || 'N/A';
        
        // Capacity information
        details['Max Capacity'] = `${obj.data.maximumCapacityTEUs || 0} TEUs`;
        details['Current Occupancy'] = `${obj.data.currentOccupancyTEUs || 0} TEUs`;
        details['Available Capacity'] = `${obj.data.availableCapacityTEUs || 0} TEUs`;
        details['Occupancy'] = `${(obj.data.occupancyPercentage || 0).toFixed(1)}%`;
        
        // Dock distances - show each dock with its distance
        if (obj.data.dockDistances && Object.keys(obj.data.dockDistances).length > 0) {
          const dockEntries = Object.entries(obj.data.dockDistances)
            .map(([dockId, distance]: [string, any]) => `${dockId}: ${distance}m`)
            .join(', ');
          details['Served Docks & Distances'] = dockEntries;
        } else if (obj.data.servedDockIds && obj.data.servedDockIds.length > 0) {
          // Fallback to just showing served dock IDs if distances not available
          details['Served Docks'] = obj.data.servedDockIds.join(', ');
        } else {
          details['Served Docks & Distances'] = 'No docks configured';
        }
      }
    } else if (obj.type === 'warehouse') {
      details['Type'] = 'Warehouse';
      if (obj.data) {
        // Warehouse properties from database (same as storage area)
        details['Name'] = obj.data.name || 'N/A';
        details['Location'] = obj.data.location || 'N/A';
        
        // Capacity information
        details['Max Capacity'] = `${obj.data.maximumCapacityTEUs || 0} TEUs`;
        details['Current Occupancy'] = `${obj.data.currentOccupancyTEUs || 0} TEUs`;
        details['Available Capacity'] = `${obj.data.availableCapacityTEUs || 0} TEUs`;
        details['Occupancy'] = `${(obj.data.occupancyPercentage || 0).toFixed(1)}%`;
        
        // Dock distances - show each dock with its distance
        if (obj.data.dockDistances && Object.keys(obj.data.dockDistances).length > 0) {
          const dockEntries = Object.entries(obj.data.dockDistances)
            .map(([dockName, distance]: [string, any]) => `${dockName}: ${distance}m`)
            .join(', ');
          details['Served Docks & Distances'] = dockEntries;
        } else if (obj.data.servedDockIds && obj.data.servedDockIds.length > 0) {
          // Fallback to just showing served dock IDs if distances not available
          details['Served Docks'] = obj.data.servedDockIds.join(', ');
        } else {
          details['Served Docks & Distances'] = 'No docks configured';
        }
      }
    }

    return details;
  }

  /**
   * Highlight the selected object with an outline effect
   */
  private highlightObject(mesh: THREE.Group): void {
    this.selectedObject = mesh;
    
    // Add a subtle emissive glow to all meshes in the group
    mesh.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const material = child.material as THREE.MeshStandardMaterial;
        if (material.emissive) {
          // Clone the material to avoid affecting other objects
          if (!child.userData['originalMaterial']) {
            child.userData['originalMaterial'] = material;
            const clonedMaterial = material.clone();
            child.material = clonedMaterial;
          }
          
          // Set highlight color (green glow) on the cloned material
          const currentMaterial = child.material as THREE.MeshStandardMaterial;
          currentMaterial.emissive.setHex(0x00ff00);
          currentMaterial.emissiveIntensity = 0.3;
        }
      }
    });
  }

  /**
   * Clear the selection highlight
   */
  private clearSelection(): void {
    if (this.selectedObject) {
      // Restore original materials
      this.selectedObject.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          if (child.userData['originalMaterial']) {
            // Dispose the cloned material to free memory
            const currentMaterial = child.material as THREE.Material;
            if (currentMaterial) {
              currentMaterial.dispose();
            }
            
            // Restore the original material
            child.material = child.userData['originalMaterial'];
            delete child.userData['originalMaterial'];
          }
        }
      });
      this.selectedObject = null;
    }
  }

  /**
   * Close the info panel
   */
  closeInfoPanel(): void {
    this.clearSelection();
    this.selectedObjectInfo = null;
  }
}
