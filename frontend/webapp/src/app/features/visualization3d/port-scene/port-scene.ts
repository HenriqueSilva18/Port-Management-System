import { AfterViewInit, Component, ElementRef, HostListener, OnDestroy, ViewChild, inject } from '@angular/core';
import * as THREE from 'three';
import { forkJoin } from 'rxjs';
import { SceneManager } from '../scene-manager';
import { Camera } from '../camera';
import Lights from '../lights';
import Ocean from '../ocean';
import { testDockRendering, verifyDockGeometry } from '../test-dock-rendering';
import { testContainerYardRendering, verifyContainerYardGeometry } from '../test-yard-rendering';
import { testWarehouseRendering, verifyWarehouseGeometry } from '../test-warehouse-rendering';
import { UIControls } from '../ui-controls';
import { PortLayoutService } from '../services/port-layout.service';
import { DocksService } from '../../../core/services/docks.service';
import { PortInfrastructure, DockData, ContainerYardData, WarehouseData } from '../port-infrastructure';
import { PortLayoutDto } from '../models/port-layout.interface';
import { InfoPanelComponent, InfoPanelData } from '../info-panel/info-panel.component';
import { ObjectPickerService } from '../services/object-picker.service';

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
  private portInfrastructure: any;
  private yardInfrastructure: any;
  private warehouseInfrastructure: any;
  private objectPicker = inject(ObjectPickerService);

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

    // TEST: Dock rendering with sample data
    this.portInfrastructure = testDockRendering();
    this.sceneManager.addObject(this.portInfrastructure.object);
    verifyDockGeometry(this.portInfrastructure);

    // TEST: Container yard rendering with sample data
    this.yardInfrastructure = testContainerYardRendering();
    this.sceneManager.addObject(this.yardInfrastructure.object);
    verifyContainerYardGeometry(this.yardInfrastructure);

    // TEST: Warehouse rendering with sample data
    this.warehouseInfrastructure = testWarehouseRendering();
    this.sceneManager.addObject(this.warehouseInfrastructure.object);
    verifyWarehouseGeometry(this.warehouseInfrastructure);

    // Initialize UI Controls
    this.initializeUIControls();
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
    
    // Register clickable objects after scene is set up
    this.registerClickableObjects();
  }

  /**
   * Register all infrastructure objects as clickable
   */
  private registerClickableObjects(): void {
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
    });

    // Register container yards
    this.yardInfrastructure.containerYards.forEach((yardMesh: THREE.Group, yardId: string) => {
      const yardData = this.yardInfrastructure.getStorageAreaLayout(yardId);
      this.objectPicker.registerObject({
        type: 'yard',
        id: yardId,
        name: yardMesh.name,
        mesh: yardMesh,
        data: yardData
      });
    });

    // Register warehouses
    this.warehouseInfrastructure.warehouses.forEach((warehouseMesh: THREE.Group, warehouseId: string) => {
      const warehouseData = this.warehouseInfrastructure.getWarehouseLayout(warehouseId);
      this.objectPicker.registerObject({
        type: 'warehouse',
        id: warehouseId,
        name: warehouseMesh.name,
        mesh: warehouseMesh,
        data: warehouseData
      });
    });

    console.log(`✓ Registered ${this.portInfrastructure.docks.size + this.yardInfrastructure.containerYards.size + this.warehouseInfrastructure.warehouses.size} clickable objects`);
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
      
      // Show info panel
      this.selectedObjectInfo = {
        type: pickedObject.type,
        id: pickedObject.id,
        name: pickedObject.name,
        position: {
          x: pickedObject.mesh.position.x,
          y: pickedObject.mesh.position.y,
          z: pickedObject.mesh.position.z
        },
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
        details['Scale'] = `${obj.data.scale?.x || 1}x`;
        details['Rotation'] = `${((obj.data.rotation?.y || 0) * 180 / Math.PI).toFixed(0)}°`;
      }
    } else if (obj.type === 'yard') {
      details['Type'] = 'Container Yard';
      if (obj.data) {
        details['Width'] = `${obj.data.dimensions?.width || 0}m`;
        details['Depth'] = `${obj.data.dimensions?.depth || 0}m`;
        details['Capacity'] = obj.data.capacity || 'N/A';
      }
    } else if (obj.type === 'warehouse') {
      details['Type'] = 'Warehouse';
      if (obj.data) {
        details['Width'] = `${obj.data.dimensions?.width || 0}m`;
        details['Height'] = `${obj.data.dimensions?.height || 0}m`;
        details['Depth'] = `${obj.data.dimensions?.depth || 0}m`;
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
