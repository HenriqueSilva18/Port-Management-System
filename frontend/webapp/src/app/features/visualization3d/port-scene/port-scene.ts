import { AfterViewInit, Component, ElementRef, HostListener, OnDestroy, ViewChild, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule, DatePipe } from '@angular/common';
import * as THREE from 'three';
import { Subscription } from 'rxjs';
import { SceneManager } from '../scene-manager';
import { Camera } from '../camera';
import Lights from '../lights';
import Ocean from '../ocean';
import { UIControls } from '../ui-controls';
import { PortInfrastructure } from '../port-infrastructure';
import { Vessels } from '../vessels';
import { ObjectPickerService, PickableObject } from '../services/object-picker.service';
import { InfoPanelComponent, InfoPanelData } from '../info-panel/info-panel.component';
import { VisualizationApiService } from '../services/visualization-api.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PhysicalResourcesService } from '../services/physical-resources.service';
import { UsersService, User } from '../../../core/services/users.service';
import { PhysicalResourceDto, NotificationDto } from '../../../api/models';
import { VesselVisitDto } from '../models';
import { TextureManager } from '../texture-manager';
import { VesselStatusService } from '../services/vessel-status.service';
import { StatusTooltipComponent } from '../status-tooltip/status-tooltip.component';
import { VesselOperationalStatus, VESSEL_STATUS_CONFIGS } from '../models/vessel-status.enum';

@Component({
  selector: 'app-port-scene',
  standalone: true,
  imports: [
    InfoPanelComponent,
    FormsModule,
    CommonModule,
    DatePipe,
    StatusTooltipComponent
  ],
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
  private vessels!: Vessels;
  private cranesGroup!: THREE.Group;
  private cranes: Map<string, THREE.Group> = new Map();
  private craneResources: PhysicalResourceDto[] = [];
  private objectPicker = inject(ObjectPickerService);
  private visualizationApi = inject(VisualizationApiService);
  private notificationService = inject(NotificationService);
  private physicalResourcesService = inject(PhysicalResourcesService);
  private usersService = inject(UsersService);
  private vesselStatusService = inject(VesselStatusService);
  private textureConfigs: Map<string, any> = new Map();
  private groundMesh: THREE.Mesh | null = null;
  private statusPollingSubscription?: Subscription;

  // Control Panel State
  controlPanelCollapsed: boolean = false;

  // Info panel state
  selectedObjectInfo: InfoPanelData | null = null;
  infoPanelVisible: boolean = false;
  currentUserRole: string = '';

  // Status tooltip state
  tooltipVisible = false;
  tooltipX = 0;
  tooltipY = 0;
  tooltipStatus: VesselOperationalStatus | null = null;
  tooltipVesselIMO: string | null = null;
  tooltipLastUpdated: Date | null = null;

  // Simulation controls
  vesselVisits: VesselVisitDto[] = [];
  selectedVisit: VesselVisitDto | null = null;
  selectedPhase: 'arrival' | 'departure' | null = null;
  checkedVisits: boolean = false;

  // Cargo animation
  private cargoTrucks: THREE.Group[] = [];
  private cargoContainers: Map<string, THREE.Group[]> = new Map(); // yardId -> containers

  // Vessel visits UI state
  visitsListVisible: boolean = true;

  // Click detection (to distinguish from drag)
  private mouseDownPos = { x: 0, y: 0 };
  private mouseDownTime = 0;

  // Selection highlight
  private selectedObject: THREE.Group | null = null;
  private outlinePass: any = null;

  // Camera follow animation
  private isFollowingVessel: boolean = false;
  private followTargetId: string | null = null;
  private cameraFollowVessel: THREE.Object3D | null = null;

  // Cinematic status overrides (US 4.2.4)
  private statusOverrides: Map<string, VesselOperationalStatus> = new Map();
  private cameraFollowTarget: THREE.Object3D | null = null;
  private cameraFollowAnimationId: number | null = null;

  // Spotlight smooth transition state (US 4.2.5)
  private currentSpotlightPos: THREE.Vector3 = new THREE.Vector3(0, 200, 0);
  private targetSpotlightPos: THREE.Vector3 = new THREE.Vector3(0, 200, 0);
  private currentSpotlightTarget: THREE.Vector3 = new THREE.Vector3(0, 0, 0);

  // Focus animation state (US 4.2.6 - interruptible animations)
  private focusAnimationId: number | null = null;

  // Background music
  private audioElement: HTMLAudioElement | null = null;
  isMusicPlaying: boolean = false;
  musicVolume: number = 0.5;

  ngAfterViewInit(): void {
    this.initScene();
    this.startAnimation();
    this.loadCurrentUser();
  }

  ngOnDestroy(): void {
    // Stop status polling
    if (this.statusPollingSubscription) {
      this.statusPollingSubscription.unsubscribe();
    }

    // Stop and clean up audio
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement = null;
    }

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

  /**
   * Handle keyboard events for info panel toggle
   * US 4.2.3: Press "i" key to toggle information overlay
   * US 4.2.7: Press "r" key to reset camera to default position
   */
  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    // Toggle info panel with "i" key
    if (event.key === 'i' || event.key === 'I') {
      event.preventDefault();
      this.toggleInfoPanel();
    }

    // Reset camera with "r" key (US 4.2.7)
    if (event.key === 'r' || event.key === 'R') {
      event.preventDefault();
      this.resetCameraToDefault();
    }
  }

  /**
   * Toggle info panel visibility
   * US 4.2.3: Show/hide info panel for selected object
   */
  private toggleInfoPanel(): void {
    if (!this.selectedObjectInfo) {
      console.log('No object selected. Click on an object first, then press "i" to view info.');
      return;
    }

    this.infoPanelVisible = !this.infoPanelVisible;
    console.log(`Info panel ${this.infoPanelVisible ? 'shown' : 'hidden'}`);
  }

  /**
   * Reset camera to default/initial position
   * US 4.2.7: Allows users to quickly regain spatial context
   */
  private resetCameraToDefault(): void {
    if (!this.camera) {
      console.warn('Camera not initialized');
      return;
    }

    console.log('Resetting camera to default position (R key pressed)');
    this.camera.resetCamera();
  }

  /**
   * Toggle background music playback
   * Initializes audio on first play (required for browser autoplay policies)
   */
  toggleMusic(): void {
    // Initialize audio element on first use
    if (!this.audioElement) {
      this.audioElement = new Audio('assets/audio/TheFatRat - Unity.mp3');
      this.audioElement.loop = true;
      this.audioElement.volume = this.musicVolume;

      // Handle when music ends (shouldn't happen with loop, but just in case)
      this.audioElement.onended = () => {
        this.isMusicPlaying = false;
      };

      // Handle errors
      this.audioElement.onerror = (e) => {
        console.error('Error loading audio file:', e);
        this.isMusicPlaying = false;
      };
    }

    // Toggle play/pause
    if (this.isMusicPlaying) {
      this.audioElement.pause();
      this.isMusicPlaying = false;
      console.log('Music paused');
    } else {
      this.audioElement.play()
        .then(() => {
          this.isMusicPlaying = true;
          console.log('Music playing');
        })
        .catch((error) => {
          console.error('Failed to play audio:', error);
          this.isMusicPlaying = false;
        });
    }
  }

  /**
   * Set music volume
   * @param volume Volume level (0.0 to 1.0)
   */
  setMusicVolume(volume: number): void {
    this.musicVolume = volume;
    if (this.audioElement) {
      this.audioElement.volume = this.musicVolume;
    }
  }

  /**
   * Load current user information for role-based filtering
   * US 4.2.3: Filter displayed information based on user role
   */
  private loadCurrentUser(): void {
    this.usersService.getCurrentUser().subscribe({
      next: (user: User) => {
        this.currentUserRole = user.role || '';
        console.log(`Current user role: ${this.currentUserRole}`);
      },
      error: (error) => {
        console.error('Failed to load current user:', error);
        this.currentUserRole = '';
      }
    });
  }

  /**
   * Check if current user has access to restricted information
   * US 4.2.3: Restricted information is only shown for Port Authority or Logistic Operators
   */
  private hasRestrictedAccess(): boolean {
    const privilegedRoles = ['Port Authority', 'Logistic Operator', 'port_authority', 'logistic_operator', 'ADMIN'];
    return privilegedRoles.some(role => this.currentUserRole.toLowerCase().includes(role.toLowerCase()));
  }


  private initScene(): void {
    const canvas = this.canvasRef.nativeElement;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    // Initialize SceneManager with shadow support
    this.sceneManager = new SceneManager();
    this.sceneManager.initialize(canvas, true);

    // Add very light fog (only affects distant objects, not the port)
    this.sceneManager.scene.fog = new THREE.FogExp2(0xb0c4de, 0.0003); // Very light fog

    // Set up camera with mouse controls
    // Adjusted for large port area (1500x1000) with warehouses and infrastructure
    this.camera = new Camera(
      {
        target: new THREE.Vector3(0, 30, 0), // Look at center, moderate height
        initialDistance: 1200, // Good distance to see wider port
        distanceMin: 50,
        distanceMax: 3000,
        initialFov: 45,
        near: 0.1,
        far: 6000 // Increased for better visibility at max zoom out
      },
      width,
      height
    );

    // Setup OrbitControls for mouse interaction
    this.camera.setupControls(canvas);

    // Cancel focus animation when user starts manually controlling the camera (US 4.2.6)
    // This prevents the "fighting" between animation and user input
    this.camera.controls.addEventListener('start', () => {
      this.cancelFocusAnimation();
    });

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
    // Ocean should have SAME WIDTH as terrain (6000) and be in front of port
    // Port ground is 1000x1000 centered at origin: edge at Z=500
    // Terrain is 6000 wide, centered at X=0
    this.ocean = new Ocean({
      size: 6000, // Same width as terrain
      waterColor: 0x006994,
      sunColor: 0xffffff,
      distortionScale: 3.7,
      sunDirection: { x: 0.70707, y: 0.70707, z: 0 }
    });
    // Position ocean: centered at X=0 (same as terrain), Z=3500 so it starts at port edge (Z=500)
    this.ocean.setPosition(0, -2, 2500);
    this.ocean.object.castShadow = false;
    this.ocean.object.receiveShadow = false;
    this.sceneManager.addObject(this.ocean.object);

    // Add ground platform to receive shadows (dock/pier surface)
    // Port ground area - extends from water level up to match dock top height
    // Wider port: 1500 (X) x 1000 (Z) for more docks on sides
    const portGroundWidth = 1500;  // X dimension (left-right)
    const portGroundDepth = 1000;  // Z dimension (front-back)
    const oceanLevel = -2;
    const dockHeight = 0; // Dock group Y position (from test file)
    const dockPlatformHeight = 1; // Dock platform thickness
    const dockPlatformLocalY = dockPlatformHeight / 2; // Platform position within dock group (0.5)
    const dockTopWorldY = dockHeight + dockPlatformLocalY; // Dock top in world space = 0.5

    // Ground box: we want bottom at oceanLevel and top at dockTopWorldY
    const portGroundHeight = dockTopWorldY + 0.5 - oceanLevel;
    const groundGeometry = new THREE.BoxGeometry(portGroundWidth, portGroundHeight, portGroundDepth);

    // === Ground texture ===
    const textureLoader = new THREE.TextureLoader();

    // Função auxiliar para repetir a textura (tiling)
    const setupTexture = (texture: THREE.Texture) => {
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(25, 15); // Ajusta a escala conforme necessário

      // Se tiveres acesso ao renderer, usa isto para melhorar a nitidez vista de longe:
      if (this.sceneManager?.renderer) {
        texture.anisotropy = this.sceneManager.renderer.capabilities.getMaxAnisotropy();
      }
    };

    // 1. Carregar as Texturas (Caminhos baseados na pasta 'assets')
    const asphaltColor = textureLoader.load('assets/texture/ground/asphalt_diff.jpg', setupTexture);
    const asphaltRough = textureLoader.load('assets/texture/ground/asphalt_rough.jpg', setupTexture);
    const asphaltDisp = textureLoader.load('assets/texture/ground/asphalt_disp.png', setupTexture);

    // 2. Configurar o Material
    const groundMaterial = new THREE.MeshStandardMaterial({
      map: asphaltColor,            // A Cor

      roughnessMap: asphaltRough,   // O Brilho (onde é seco vs molhado)
      roughness: 1,                 // Base roughness

      // Como tens um mapa '_disp' (Displacement) e não '_nor' (Normal):
      // Vamos usá-lo como 'bumpMap' para dar relevo sem pesar muito na geometria.
      bumpMap: asphaltDisp,
      bumpScale: 0.05,              // <--- Ajusta isto! Se for muito alto, fica estranho.

      metalness: 0                  // Asfalto não é metal
    });

    // === Mesh Setup ===
    this.groundMesh = new THREE.Mesh(groundGeometry, groundMaterial);

    // BoxGeometry is centered, so position at midpoint: bottom + height/2
    this.groundMesh.position.y = oceanLevel + portGroundHeight / 2;

    this.groundMesh.castShadow = false;
    this.groundMesh.receiveShadow = true;

    this.sceneManager.addObject(this.groundMesh);

    // Create forest landscape around the port
    this.createForestLandscape();

    // Load textures from backend
    this.loadTextureConfigurations();

    // Load port layout from API
    this.loadPortLayoutFromAPI();

    // Load vessel visits
    this.loadVesselVisits();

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
        // Positions come from API, no offset needed
        this.sceneManager.addObject(this.portInfrastructure.object);
        console.log('\n✓ Port infrastructure added to scene');

        // Apply textures to infrastructure
        this.applyTexturesToScene();

        // Load vessels after infrastructure is loaded
        this.loadVesselsFromAPI();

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
   * Load vessels from backend API
   * Requirements: 3.1, 3.2, 3.3, 3.4, 3.5
   */
  private loadVesselsFromAPI(): void {
    // Fetch approved vessel visit notifications
    this.notificationService.searchNotifications({ status: 1 }).subscribe({
      next: (notifications: NotificationDto[]) => {
        console.log('\n=== Loading Vessels from API ===');
        console.log(`Received ${notifications.length} approved notifications`);

        // Debug: Log all notifications
        notifications.forEach((n: NotificationDto, i: number) => {
          console.log(`[DEBUG] Notification ${i + 1}: ID=${n.id}, IMO=${n.vesselIMO}, Dock=${n.assignedDock}, Status=${n.status}`);
        });

        // Create Vessels instance with dock layouts for positioning
        const dockLayouts = new Map();
        this.portInfrastructure.docks.forEach((dockMesh, dockId) => {
          const layout = this.portInfrastructure.getDockLayout(dockId);
          if (layout) {
            dockLayouts.set(dockId, layout);
          }
        });

        console.log(`[DEBUG] Available docks in visualization: ${Array.from(dockLayouts.keys()).join(', ')}`);

        // Set default anchorage position (away from port area, visible from default camera)
        const defaultAnchorage = new THREE.Vector3(-150, 7, -150);

        this.vessels = new Vessels(dockLayouts, defaultAnchorage);

        // Create vessels from approved notifications
        const vesselCount = this.vessels.createVesselsFromNotifications(notifications);
        console.log(`✓ Created ${vesselCount} vessels`);

        // Add vessels to the scene
        this.sceneManager.addObject(this.vessels.object);
        console.log('✓ Vessels added to scene');

        // Register vessels as clickable objects
        this.registerVesselObjects();

        // Update dock labels to show which docks are occupied
        this.updateDockLabelsForOccupancy();

        // Start polling for vessel status updates
        this.startStatusPolling();

        // Load cranes after vessels
        this.loadCranesFromAPI();
      },
      error: (error: Error) => {
        console.error('Failed to load vessels from API:', error);
        console.error('Error details:', error.message || error);

        // Create empty vessels instance to prevent errors
        this.vessels = new Vessels();
        this.sceneManager.addObject(this.vessels.object);

        console.log('Created empty vessels instance due to API error');

        // Still try to load cranes
        this.loadCranesFromAPI();
      }
    });
  }

  /**
   * Load cranes from backend API
   */
  private loadCranesFromAPI(): void {
    // Create cranes group
    this.cranesGroup = new THREE.Group();
    this.cranesGroup.name = 'Cranes';

    // Load crane resources
    this.physicalResourcesService.getCranesWithAssignedAreas().subscribe({
      next: (cranes) => {
        console.log('\n=== Loading Cranes from API ===');
        console.log(`Received ${cranes.length} cranes with assigned areas`);

        this.craneResources = cranes;

        // Get dock layouts from infrastructure
        const dockLayouts = new Map();
        this.portInfrastructure.docks.forEach((dockMesh, dockId) => {
          const layout = this.portInfrastructure.getDockLayout(dockId);
          if (layout) {
            dockLayouts.set(dockId, layout);
          }
        });

        // Get storage area layouts from infrastructure
        const storageAreaLayouts = new Map();
        this.portInfrastructure.containerYards.forEach((yardMesh, yardId) => {
          const layout = this.portInfrastructure.getStorageAreaLayout(yardId);
          if (layout) {
            storageAreaLayouts.set(yardId, layout);
          }
        });

        // Count cranes per dock for distribution
        const cranesPerDock = new Map<string, number>();
        cranes.forEach((resource) => {
          if (resource.assignedArea) {
            cranesPerDock.set(resource.assignedArea, (cranesPerDock.get(resource.assignedArea) || 0) + 1);
          }
        });

        console.log('[CRANE] Cranes per dock/area:', Array.from(cranesPerDock.entries()));

        // Track crane index per dock for positioning
        const craneIndexPerDock = new Map<string, number>();

        // Create cranes
        let cranesCreated = 0;
        let cranesSkipped = 0;

        cranes.forEach((resource) => {
          if (!resource.code || !resource.assignedArea) {
            console.warn('[CRANE] Skipping resource without code or assigned area:', resource);
            cranesSkipped++;
            return;
          }

          try {
            const dockId = resource.assignedArea;
            const craneIndex = craneIndexPerDock.get(dockId) || 0;
            const totalCranes = cranesPerDock.get(dockId) || 1;

            console.log(`[CRANE] Creating crane: ${resource.code} at ${resource.assignedArea} (crane ${craneIndex + 1}/${totalCranes})`);

            craneIndexPerDock.set(dockId, craneIndex + 1);

            const crane = this.createCrane(resource, dockLayouts, storageAreaLayouts, craneIndex, totalCranes);
            if (crane) {
              this.cranes.set(resource.code, crane);
              this.cranesGroup.add(crane);
              cranesCreated++;
              console.log(`[CRANE] ✓ Successfully added crane ${resource.code} to scene`);
            } else {
              console.warn(`[CRANE] ✗ createCrane returned null for ${resource.code}`);
              cranesSkipped++;
            }
          } catch (error) {
            console.error(`[CRANE] Failed to create crane ${resource.code}:`, error);
            cranesSkipped++;
          }
        });

        console.log(`[CRANE] Summary: ${cranesCreated} created, ${cranesSkipped} skipped`);

        // Add cranes group to scene
        this.sceneManager.addObject(this.cranesGroup);
        console.log('✓ Cranes added to scene');

        // Register cranes as clickable objects
        this.registerCraneObjects();
      },
      error: (error) => {
        console.error('Failed to load cranes from API:', error);
        console.error('Error details:', error.message || error);
      }
    });
  }

  /**
   * Create a crane 3D model
   */
  private createCrane(
    resource: PhysicalResourceDto,
    dockLayouts: Map<string, any>,
    storageAreaLayouts: Map<string, any>,
    craneIndex: number = 0,
    totalCranes: number = 1
  ): THREE.Group | null {
    const craneGroup = new THREE.Group();
    craneGroup.name = resource.code || 'Unknown Crane';

    // Determine crane type and dimensions
    const craneType = resource.type?.toLowerCase() || '';
    let towerHeight = 20;
    let boomLength = 30;
    let craneColor = 0xffaa00;

    if (craneType.includes('ship-to-shore') || craneType.includes('sts')) {
      towerHeight = 40;
      boomLength = 60;
      craneColor = 0xff6600;
    } else if (craneType.includes('yard') || craneType.includes('gantry') || craneType.includes('rtg')) {
      towerHeight = 20;
      boomLength = 30;
      craneColor = 0xffcc00;
    }

    // Create crane components
    const baseSize = 8;
    const towerRadius = 1.5;
    const boomHeight = 2;
    const boomWidth = 1.5;
    const trolleySize = 2;

    // 1. Base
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

    // 2. Tower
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

    // 3. Boom
    const boomGeometry = new THREE.BoxGeometry(boomLength, boomHeight, boomWidth);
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

    // 4. Trolley
    const trolleyGeometry = new THREE.BoxGeometry(trolleySize, trolleySize * 1.5, trolleySize);
    const trolleyMaterial = new THREE.MeshStandardMaterial({
      color: 0x333333,
      roughness: 0.5,
      metalness: 0.6
    });
    const trolley = new THREE.Mesh(trolleyGeometry, trolleyMaterial);
    trolley.position.y = 2 + towerHeight - boomHeight / 2 - trolleySize * 0.75;
    trolley.position.x = boomLength / 4;
    trolley.castShadow = true;
    trolley.receiveShadow = true;
    craneGroup.add(trolley);

    // 5. Add label
    const label = this.createCraneLabel(resource.code || 'CRANE', craneColor);
    label.position.y = 2 + towerHeight + 3;
    craneGroup.add(label);

    // Position crane
    const assignedArea = resource.assignedArea || '';
    let positioned = false;

    // Try to match with dock
    const dockLayout = dockLayouts.get(assignedArea);
    if (dockLayout) {
      try {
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

        positioned = true;
        console.log(`[CRANE] Positioned crane ${resource.code} (${craneIndex + 1}/${totalCranes}) at dock ${assignedArea}`);
      } catch (error) {
        console.error(`[CRANE] Failed to position crane ${resource.code} at dock ${assignedArea}:`, error);
        return null;
      }
    }

    // Try to match with storage area
    if (!positioned) {
      const storageLayout = storageAreaLayouts.get(assignedArea);
      if (storageLayout) {
        try {
          craneGroup.position.set(
            storageLayout.position.x,
            storageLayout.position.y,
            storageLayout.position.z
          );
          positioned = true;
          console.log(`[CRANE] Positioned crane ${resource.code} at yard ${assignedArea}`);
        } catch (error) {
          console.error(`[CRANE] Failed to position crane ${resource.code} at yard ${assignedArea}:`, error);
          return null;
        }
      }
    }

    if (!positioned) {
      console.error(`[CRANE] Invalid area reference for crane ${resource.code}: ${assignedArea}`);
      return null;
    }

    return craneGroup;
  }

  /**
   * Create a text label for crane
   */
  private createCraneLabel(text: string, backgroundColor: number): THREE.Sprite {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    canvas.width = 512;
    canvas.height = 128;

    context.fillStyle = `#${backgroundColor.toString(16).padStart(6, '0')}`;
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.font = `bold 64px Arial`;
    context.fillStyle = 'white';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, canvas.width / 2, canvas.height / 2);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;

    const spriteMaterial = new THREE.SpriteMaterial({
      map: texture,
      transparent: false
    });

    const sprite = new THREE.Sprite(spriteMaterial);
    sprite.scale.set(20, 5, 1);

    return sprite;
  }

  /**
   * Register crane objects as clickable
   */
  private registerCraneObjects(): void {
    if (!this.cranes) {
      return;
    }

    let totalRegistered = 0;

    this.cranes.forEach((craneMesh: THREE.Group, craneCode: string) => {
      const craneData = this.craneResources.find(c => c.code === craneCode);
      this.objectPicker.registerObject({
        type: 'crane',
        id: craneCode,
        name: craneMesh.name,
        mesh: craneMesh,
        data: craneData
      });
      totalRegistered++;
    });

    console.log(`✓ Registered ${totalRegistered} crane objects`);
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

    // Clear existing vessels
    if (this.vessels) {
      this.sceneManager.scene.remove(this.vessels.object);
      this.vessels.dispose();
    }

    // Clear existing cranes
    if (this.cranesGroup) {
      this.sceneManager.scene.remove(this.cranesGroup);
      this.cranes.clear();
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

      // Ensure camera stays above ground/water (Y=2)
      if (this.camera && this.camera.object) {
        if (this.camera.object.position.y < 2) {
          this.camera.object.position.y = 2;
        }
      }

      // Ensure orbit controls target stays at or above ground level (Y=0)
      if (this.camera && this.camera.controls) {
        if (this.camera.controls.target.y < 0) {
          this.camera.controls.target.y = 0;
        }
      }

      // Update ocean animation
      if (this.ocean) {
        this.ocean.update(delta);
      }

      // Update vessel animations
      if (this.vessels) {
        this.vessels.update(delta);
      }

      // Update dock labels for occupancy in every frame
      if (this.vessels && this.portInfrastructure) {
        this.updateDockLabelsForOccupancy();
      }

      // Update UI controls (FPS counter)
      if (this.uiControls) {
        this.uiControls.update();

        // Update scene info every 60 frames (~1 second at 60fps)
        if (Math.floor(this.clock.elapsedTime * 60) % 60 === 0) {
          this.uiControls.updateSceneInfo(this.sceneManager.scene, this.sceneManager.renderer);
        }
      }

      // Pulse all status indicators in the scene (US 4.2.4)
      this.sceneManager.scene.traverse((obj) => {
        if (obj.name === 'StatusIndicator' && obj instanceof THREE.Mesh) {
          const material = obj.material as THREE.MeshStandardMaterial;
          const phase = obj.userData['pulsePhase'] || 0;
          const pulse = Math.sin(phase + Date.now() * 0.003) * 0.3 + 0.7;
          material.emissiveIntensity = pulse;
          obj.rotation.y += delta * 0.5;
        }
      });

      // Update selection spotlight (US 4.2.5)
      if (this.lights) {
        if (this.selectedObjectInfo && this.selectedObjectInfo.position) {
          const pos = this.selectedObjectInfo.position;

          // Target position is 200 units above object center
          const intendedPos = new THREE.Vector3(pos.x, pos.y + 200, pos.z);
          this.targetSpotlightPos.copy(intendedPos);

          // Smoothly interpolate current position to target (Traveling effect)
          // Reduced lerp factor to 0.05 for smoother, heavier feel (like the camera)
          this.currentSpotlightPos.lerp(this.targetSpotlightPos, 0.05);

          // Also interpolate the TARGET aim point so it doesn't snap instantly
          const intendedTarget = new THREE.Vector3(pos.x, pos.y, pos.z);
          this.currentSpotlightTarget.lerp(intendedTarget, 0.05);

          this.lights.updateSelectionSpotlight(
            this.currentSpotlightPos,
            this.currentSpotlightTarget,
            true
          );
        } else {
          // If no selection, keep spotlight "parked" above camera but inactive
          // Or just keep it at last known position to prevent jumping
          this.lights.updateSelectionSpotlight(
            this.camera.object.position,
            new THREE.Vector3(0, 0, 0),
            false
          );
        }
      }
    });

    // Note: registerClickableObjects() is now called after API data loads in loadPortLayoutFromAPI()
  }

  /**
   * Start polling for vessel status updates
   */
  private startStatusPolling(): void {
    console.log('Starting vessel status polling...');

    this.statusPollingSubscription = this.vesselStatusService.startPolling().subscribe({
      next: (statusMap) => {
        console.log(`Polling update: Received status for ${statusMap.size} vessels.`);

        // Update vessel visual indicators based on status
        statusMap.forEach((statusInfo, notificationId) => {
          if (this.vessels) {
            // Check for override (US 4.2.4)
            const actualStatus = this.statusOverrides.get(notificationId) || statusInfo.status;
            this.vessels.updateVesselStatus(notificationId, actualStatus);
          }

          // If current tooltip is for this vessel, update tooltip data in real-time
          if (this.tooltipVisible && this.tooltipVesselIMO === statusInfo.vesselIMO) {
            const status = this.statusOverrides.get(notificationId) || statusInfo.status;
            this.tooltipStatus = status;
            this.tooltipLastUpdated = statusInfo.lastUpdated;
          }

          // If current Info Panel is for this vessel, update its details in real-time (US 4.2.4)
          const isSelected = this.selectedObjectInfo &&
            (this.selectedObjectInfo.id.toLowerCase() === notificationId.toLowerCase());

          if (this.infoPanelVisible && isSelected) {
            // Check for override first - normalize ID for case-insensitivity
            const status = this.statusOverrides.get(notificationId.toLowerCase()) || statusInfo.status;
            const config = VESSEL_STATUS_CONFIGS[status];
            // Immutable update for reactivity
            this.selectedObjectInfo = {
              ...this.selectedObjectInfo!,
              details: {
                ...this.selectedObjectInfo!.details,
                'Operational Status': `${config.icon} ${config.label}`,
                'Status Description': config.description
              }
            };
          }

          // Update ALL vessel indicators in the scene
          this.sceneManager.scene.traverse((obj) => {
            if (obj.name.toLowerCase() === `vessel_${notificationId.toLowerCase()}`) {
              const indicator = obj.getObjectByName('StatusIndicator') as THREE.Mesh;
              if (indicator && indicator.material) {
                // Check for override first - normalize ID for case-insensitivity
                const status = this.statusOverrides.get(notificationId.toLowerCase()) || statusInfo.status;
                const config = VESSEL_STATUS_CONFIGS[status];
                const mat = indicator.material as THREE.MeshStandardMaterial;
                mat.color.setHex(config.color);
                mat.emissive.setHex(config.color);
              }
            }
          });
        });
      },
      error: (error) => {
        console.error('Error in status polling:', error);
      }
    });
  }

  /**
   * Helper to update vessel status visually and in info panel (US 4.2.4)
   */
  private updateVesselVisualStatus(vesselId: string, status: VesselOperationalStatus): void {
    this.statusOverrides.set(vesselId.toLowerCase(), status);

    // Find the indicator in the scene and update it IMMEDIATELY
    this.sceneManager.scene.traverse((obj) => {
      if (obj.name.toLowerCase() === `vessel_${vesselId.toLowerCase()}`) {
        const indicator = obj.getObjectByName('StatusIndicator') as THREE.Mesh;
        if (indicator && indicator.material) {
          const config = VESSEL_STATUS_CONFIGS[status];
          const mat = indicator.material as THREE.MeshStandardMaterial;
          mat.color.setHex(config.color);
          mat.emissive.setHex(config.color);
        }
      }
    });

    // Also update Info Panel if open
    if (this.infoPanelVisible && this.selectedObjectInfo &&
      (this.selectedObjectInfo.id.toLowerCase() === vesselId.toLowerCase())) {
      const config = VESSEL_STATUS_CONFIGS[status];
      this.selectedObjectInfo = {
        ...this.selectedObjectInfo,
        details: {
          ...this.selectedObjectInfo.details,
          'Operational Status': `${config.icon} ${config.label}`,
          'Status Description': config.description
        }
      };
    }
  }

  /**
   * Handle mouse move for tooltip display
   */
  onMouseMove(event: MouseEvent): void {
    const canvas = this.canvasRef.nativeElement;
    const pickedObject = this.objectPicker.pickObject(
      event.clientX,
      event.clientY,
      this.camera.object,
      canvas
    );

    if (pickedObject && pickedObject.type === 'vessel') {
      // Show tooltip for vessel
      const notificationId = pickedObject.id;
      const statusInfo = this.vesselStatusService.getVesselStatus(notificationId);

      if (statusInfo) {
        this.tooltipVisible = true;
        this.tooltipX = event.clientX + 15;
        this.tooltipY = event.clientY + 15;
        // Check for override (US 4.2.4) - normalize ID for case-insensitivity
        this.tooltipStatus = this.statusOverrides.get(notificationId.toLowerCase()) || statusInfo.status;
        this.tooltipVesselIMO = statusInfo.vesselIMO;
        this.tooltipLastUpdated = statusInfo.lastUpdated;
      }
    } else {
      // Hide tooltip
      this.tooltipVisible = false;
    }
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
   * Register all vessel objects as clickable
   */
  private registerVesselObjects(): void {
    if (!this.vessels) {
      return;
    }

    let totalRegistered = 0;

    // Register vessels with their notification data
    this.vessels.vessels.forEach((vesselMesh: THREE.Group, notificationId: string) => {
      const notificationData = this.vessels.vesselNotifications.get(notificationId);
      this.objectPicker.registerObject({
        type: 'vessel',
        id: notificationId,
        name: vesselMesh.name,
        mesh: vesselMesh,
        data: notificationData
      });
      totalRegistered++;
    });

    console.log(`✓ Registered ${totalRegistered} vessel objects`);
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

      this.focusOnObject(pickedObject.mesh);

      // Calculate Visual Center for precise spotlighting (US 4.2.5)
      const box = new THREE.Box3().setFromObject(pickedObject.mesh);
      const center = new THREE.Vector3();
      box.getCenter(center);

      // Store selected object info (but don't show panel yet - wait for "i" key)
      this.selectedObjectInfo = {
        type: pickedObject.type,
        id: pickedObject.id,
        name: pickedObject.name,
        position: center, // Use calculated center instead of mesh position
        details: this.getObjectDetails(pickedObject)
      };

      // Add status to info panel if it's a vessel
      if (pickedObject.type === 'vessel') {
        const vesselId = pickedObject.id;
        const statusInfo = this.vesselStatusService.getVesselStatus(vesselId);

        // Check for override (US 4.2.4) - normalize for case-insensitivity
        const currentStatus = this.statusOverrides.get(vesselId.toLowerCase()) || (statusInfo ? statusInfo.status : null);

        if (currentStatus !== null) {
          const config = VESSEL_STATUS_CONFIGS[currentStatus];
          // Use immutable update for the whole object to ensure Angular sees it
          this.selectedObjectInfo = {
            ...this.selectedObjectInfo,
            details: {
              ...this.selectedObjectInfo.details,
              'Operational Status': `${config.icon} ${config.label}`,
              'Status Description': config.description
            }
          };
        } else {
          // Fallback if status not in cache yet
          this.selectedObjectInfo.details['Operational Status'] = '⏳ Synchronizing...';
          this.selectedObjectInfo.details['Status Description'] = 'Fetching real-time status from harbor authority...';
        }
      }

      console.log(`Selected ${pickedObject.type}: ${pickedObject.name} (press 'i' to view info)`);
    } else {
      // Clear selection if clicking on empty space
      this.clearSelection();
      this.selectedObjectInfo = null;
    }
  }

  /**
   * Cancel any ongoing focus animation (US 4.2.6 - interruptible animations)
   * Called when user starts manually controlling the camera
   */
  private cancelFocusAnimation(): void {
    if (this.focusAnimationId !== null) {
      cancelAnimationFrame(this.focusAnimationId);
      this.focusAnimationId = null;
    }
  }

  /**
   * Focus camera on an object with smooth horizontal movement
   * US 4.2.2: The camera must move horizontally to focus on the center point of the selected element
   * US 4.2.6: Animation is interruptible - user input cancels the animation
   * Maintains current viewing angle, only adjusts position horizontally and zoom
   */
  private focusOnObject(object: THREE.Group): void {
    if (!this.camera || !this.camera.object) return;

    // Cancel any existing focus animation before starting a new one
    this.cancelFocusAnimation();

    // Calculate bounding box of the object
    const box = new THREE.Box3().setFromObject(object);
    const center = new THREE.Vector3();
    box.getCenter(center);

    // Calculate object size to determine appropriate zoom distance
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z);

    // Adjust zoom distance based on object type
    let zoomDistance = maxDim * 2.5;
    if (object.userData['type'] === 'yard') {
      zoomDistance = maxDim * 3.5;
    } else if (object.userData['type'] === 'dock') {
      zoomDistance = maxDim * 1;
    } else if (object.userData['type'] === 'warehouse') {
      zoomDistance = maxDim * 1.5;
    } else if (object.userData['type'] === 'vessel') {
      zoomDistance = maxDim * 2.8;
    } else if (object.userData['type'] === 'crane') {
      zoomDistance = maxDim * 2.5;
    }

    // Get current camera direction (maintain current viewing angle)
    const currentPos = this.camera.object.position.clone();
    const currentTarget = this.camera.controls ? this.camera.controls.target.clone() : new THREE.Vector3(0, 0, 0);
    const currentDirection = currentPos.clone().sub(currentTarget).normalize();

    // Calculate new camera position: same direction from new center, adjusted distance
    const targetCameraPos = center.clone().add(currentDirection.multiplyScalar(zoomDistance));

    // Keep camera above ground (minimum height)
    if (targetCameraPos.y < 15) targetCameraPos.y = 15;

    const startPos = this.camera.object.position.clone();
    const startTarget = currentTarget.clone();
    const duration = 800; // Slightly faster transition
    const startTime = Date.now();

    const animateFocus = () => {
      // Check if animation was cancelled (user interaction)
      if (this.focusAnimationId === null) {
        return; // Animation was cancelled, stop
      }

      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // Ease out cubic

      // Smoothly move camera position
      this.camera.object.position.lerpVectors(startPos, targetCameraPos, eased);

      // Safety: Prevent camera from going under the world
      // US 4.2.7: Camera Y-limit for better spatial context
      if (this.camera && this.camera.object) {
        if (this.camera.object.position.y < 2) {
          this.camera.object.position.y = 2;
        }
      }

      // Smoothly move orbit controls target to object center
      if (this.camera.controls) {
        this.camera.controls.target.lerpVectors(startTarget, center, eased);
        this.camera.controls.update();
      }

      if (progress < 1) {
        this.focusAnimationId = requestAnimationFrame(animateFocus);
      } else {
        // Animation completed, clear the ID
        this.focusAnimationId = null;
      }
    };

    // Start animation and store the ID
    this.focusAnimationId = requestAnimationFrame(animateFocus);
  }

  /**
   * Toggle vessel visits panel visibility
   */
  togglePanel(): void {
    this.visitsListVisible = !this.visitsListVisible;
  }

  /**
   * Get detailed information about an object
   * US 4.2.3: Filter displayed information based on user role
   */
  private getObjectDetails(obj: any): { [key: string]: any } {
    const details: { [key: string]: any } = {};

    // Check if user has privileged role for restricted information
    const hasRestrictedAccess = this.hasRestrictedAccess();

    if (obj.type === 'vessel') {
      if (obj.data) {
        const notification = obj.data;

        // General data - always displayed
        // Name is now shown as title, Notification ID is shown as the main ID field
        details['IMO Number'] = notification.vesselIMO || 'N/A';
        details['Type'] = 'Vessel';
        details['Assigned Dock'] = notification.assignedDock || 'Anchorage (No dock assigned)';
        details['Cargo Volume'] = notification.cargoVolume ? `${notification.cargoVolume} TEU` : 'N/A';

        // Restricted information
        if (hasRestrictedAccess) {
          if (notification.expectedArrival) {
            details['Expected Arrival'] = new Date(notification.expectedArrival).toLocaleString();
          }
          if (notification.expectedDeparture) {
            details['Expected Departure'] = new Date(notification.expectedDeparture).toLocaleString();
          }

          if (notification.specialRequirements) {
            details['Special Requirements'] = notification.specialRequirements;
          }

          if (notification.organizationId) {
            details['Organization ID'] = notification.organizationId;
          }
        } else {
          details['Schedule'] = 'Restricted - Port Authority/Logistic Operator only';
        }
      }
    } else if (obj.type === 'dock') {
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
    } else if (obj.type === 'container') {
      details['Type'] = 'Cargo Container';
      if (obj.data) {
        details['Cargo Type'] = obj.data.cargoType || 'Containers';
        details['Volume'] = `${obj.data.cargoVolume || 20} TEU`;
        details['Yard ID'] = obj.data.yardId || 'N/A';
        details['Container Number'] = `#${(obj.data.index || 0) + 1}`;
        details['Status'] = 'Stored';
      }
    }

    return details;
  }

  /**
   * Highlight the selected object with an outline effect
   */
  private highlightObject(mesh: THREE.Group): void {
    this.selectedObject = mesh;

    mesh.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        // Guarda o material original se ainda não existir
        if (!child.userData['originalMaterial']) {
          child.userData['originalMaterial'] = child.material;

          // Clona para não afetar outros objetos que partilhem o material
          const material = Array.isArray(child.material)
            ? child.material[0].clone()
            : child.material.clone();

          // Adiciona emissive (brilho/destaque)
          if ('emissive' in material) {
            (material as THREE.MeshStandardMaterial).emissive.setHex(0xFFD700); // Dourado/Amarelo
            (material as THREE.MeshStandardMaterial).emissiveIntensity = 0.5;
          }

          child.material = material;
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
    this.infoPanelVisible = false;
  }

  /**
   * Update dock labels to show occupancy status
   */
  private updateDockLabelsForOccupancy(): void {
    if (!this.vessels || !this.portInfrastructure) {
      return;
    }

    // Get the set of currently docked vessel docks
    const occupiedDocks = this.vessels.getOccupiedDocks();

    // Update each dock's label based on its occupancy state
    this.portInfrastructure.docks.forEach((dockGroup, dockId) => {
      const isOccupied = occupiedDocks.has(dockId);
      const label = dockGroup.getObjectByName('Label') as THREE.Sprite;

      if (label && label.material) {
        // A simple check to avoid unnecessary texture updates
        const needsUpdate = (label.userData['isOccupied'] !== isOccupied);
        if (needsUpdate) {
          this.updateDockLabel(label, dockId, isOccupied);
          label.userData['isOccupied'] = isOccupied; // Store current state
        }
      }
    });
  }

  /**
   * Update a dock label sprite with occupancy status
   */
  private updateDockLabel(sprite: THREE.Sprite, dockName: string, isOccupied: boolean): void {
    // Create canvas for text texture
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return;

    // Set canvas size
    canvas.width = 512;
    canvas.height = 128;

    // Configure background
    if (isOccupied) {
      // Red/warning background for occupied docks
      context.fillStyle = 'rgba(220, 53, 69, 0.9)'; // Bootstrap danger red
    } else {
      // Normal dark background
      context.fillStyle = 'rgba(0, 0, 0, 0.7)';
    }
    context.fillRect(0, 0, canvas.width, canvas.height);

    // Add warning symbol if occupied
    let displayText = dockName;
    if (isOccupied) {
      displayText = '⚠ ' + dockName + ' ⚠';
    }

    // Add text
    context.font = 'bold 56px Arial';
    context.fillStyle = '#FFFFFF';
    context.strokeStyle = '#000000';
    context.lineWidth = 4;
    context.textAlign = 'center';
    context.textBaseline = 'middle';

    // Draw text with outline for better visibility
    context.strokeText(displayText, canvas.width / 2, canvas.height / 2);
    context.fillText(displayText, canvas.width / 2, canvas.height / 2);

    // Update the sprite's texture
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;

    if (sprite.material instanceof THREE.SpriteMaterial) {
      sprite.material.map = texture;
      sprite.material.needsUpdate = true;
    }
  }

  /**
   * Get human-readable cargo type name
   */
  private getCargoTypeName(cargoType: number | undefined): string {
    if (cargoType === undefined || cargoType === null) return 'N/A';

    const cargoTypes: { [key: number]: string } = {
      0: 'Containers',
      1: 'Bulk',
      2: 'Liquid',
      3: 'General Cargo',
      4: 'Vehicles',
      5: 'Passengers'
    };

    return cargoTypes[cargoType] || `Unknown (${cargoType})`;
  }

  /**
   * Get human-readable notification status name
   */
  private getNotificationStatusName(status: number | undefined): string {
    if (status === undefined || status === null) return 'N/A';

    const statuses: { [key: number]: string } = {
      0: 'Pending',
      1: 'Approved',
      2: 'Rejected',
      3: 'Cancelled',
      4: 'Completed'
    };

    return statuses[status] || `Unknown (${status})`;
  }

  /**
   * Select a vessel visit and phase (arrival or departure)
   */
  selectVisit(visit: VesselVisitDto, phase: 'arrival' | 'departure'): void {
    this.selectedVisit = visit;
    this.selectedPhase = phase;
    console.log('Selected visit:', visit, 'Phase:', phase);

    // Clear previous selection and camera animations to avoid conflicts
    this.clearSelection();
    this.selectedObjectInfo = null;
    this.infoPanelVisible = false;
    this.clearCargoAnimations();
    this.stopCameraFollow();

    // Update lighting based on time of day
    const dateTime = phase === 'arrival' ? visit.expectedArrival : visit.expectedDeparture;
    this.updateSceneLighting(dateTime);

    if (phase === 'arrival') {
      // Show vessel arriving and docking with cinematic camera (US 4.2.4)
      this.updateVesselVisualStatus(visit.notificationId, VesselOperationalStatus.ARRIVING);
      this.showVesselAtDock(visit);

      // Start cargo operations after vessel docks (12 seconds + 2 second delay)
      setTimeout(() => {
        this.updateVesselVisualStatus(visit.notificationId, VesselOperationalStatus.UNLOADING);
        this.startCargoUnloading(visit);

        // Return to Waiting after unloading finishes (approx 15-20s)
        setTimeout(() => {
          this.updateVesselVisualStatus(visit.notificationId, VesselOperationalStatus.WAITING);
        }, 15000);
      }, 14000);
    } else {
      // Show vessel already docked (instantaneous)
      this.updateVesselVisualStatus(visit.notificationId, VesselOperationalStatus.WAITING);
      this.showVesselDocked(visit);

      // Start cargo loading before vessel departs
      this.updateVesselVisualStatus(visit.notificationId, VesselOperationalStatus.LOADING);
      this.startCargoLoading(visit);

      // Show vessel departing after cargo is loaded
      // Wait for all trucks to complete: 5 trucks * 2s stagger + 6s travel + 2s buffer = 18s
      setTimeout(() => {
        this.animateVesselDeparture(visit);
      }, 18000);
    }
  }

  /**
   * Stop camera follow animation
   */
  private stopCameraFollow(): void {
    if (this.cameraFollowAnimationId !== null) {
      cancelAnimationFrame(this.cameraFollowAnimationId);
      this.cameraFollowAnimationId = null;
    }
    this.cameraFollowTarget = null;
  }

  /**
   * Start cinematic camera that follows the vessel
   * US 4.2.2: Camera moves horizontally to focus on the center of the selected element
   * The user can still control the camera during the animation
   */
  private startCinematicCamera(vessel: THREE.Object3D, _dockPosition: THREE.Vector3, phase: 'arrival' | 'departure'): void {
    if (!this.camera || !this.camera.object) return;

    this.cameraFollowTarget = vessel;

    // Get current camera direction to maintain viewing angle
    const currentPos = this.camera.object.position.clone();
    const currentTarget = this.camera.controls ? this.camera.controls.target.clone() : new THREE.Vector3(0, 0, 0);
    const currentDirection = currentPos.clone().sub(currentTarget).normalize();
    const currentDistance = currentPos.distanceTo(currentTarget);

    // Use a good viewing distance for the vessel animation
    const viewDistance = Math.max(currentDistance, phase === 'arrival' ? 150 : 120);

    // Initial camera setup - move to see the vessel from current angle
    const vesselStartPos = vessel.position.clone();
    const initialCameraPos = vesselStartPos.clone().add(currentDirection.multiplyScalar(viewDistance));

    // Ensure camera is above ground
    if (initialCameraPos.y < 30) initialCameraPos.y = 30;

    // Smooth initial transition to viewing position
    const startPos = this.camera.object.position.clone();
    const startTarget = currentTarget.clone();
    const transitionDuration = 1500;
    const transitionStart = Date.now();

    const initialTransition = () => {
      const elapsed = Date.now() - transitionStart;
      const progress = Math.min(elapsed / transitionDuration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);

      // Move camera to initial viewing position
      this.camera.object.position.lerpVectors(startPos, initialCameraPos, eased);

      // Move target to vessel
      if (this.camera.controls) {
        this.camera.controls.target.lerpVectors(startTarget, vesselStartPos, eased);
        this.camera.controls.update();
      }

      if (progress < 1) {
        requestAnimationFrame(initialTransition);
      } else {
        // After initial transition, start following the vessel (target only)
        this.startTargetFollow();
      }
    };

    initialTransition();
  }

  /**
   * Follow the vessel by updating only the orbit controls target
   * This allows the user to freely move the camera while the target follows the vessel
   */
  private startTargetFollow(): void {
    if (!this.cameraFollowTarget || !this.camera || !this.camera.controls) return;

    const followTarget = () => {
      if (!this.cameraFollowTarget || !this.camera || !this.camera.controls) {
        return;
      }

      // Get vessel's current position
      const vesselPos = this.cameraFollowTarget.position.clone();
      vesselPos.y += 5; // Look at vessel center, not base

      // Smoothly update orbit controls target to follow vessel
      // Use a gentle lerp so user can still control the camera
      this.camera.controls.target.lerp(vesselPos, 0.05);
      this.camera.controls.update();

      // Continue following
      this.cameraFollowAnimationId = requestAnimationFrame(followTarget);
    };

    followTarget();
  }

  /**
   * Show a vessel approaching and docking at its assigned dock
   */
  private showVesselAtDock(visit: VesselVisitDto): void {
    if (!this.portInfrastructure) {
      console.warn('Port infrastructure not loaded');
      return;
    }

    // Find the dock
    let dockObject: THREE.Object3D | null = null;
    this.portInfrastructure.object.traverse((child: THREE.Object3D) => {
      if (child.userData['id'] === visit.assignedDock || child.name === visit.assignedDock) {
        dockObject = child;
      }
    });

    if (!dockObject) {
      console.warn('Dock not found:', visit.assignedDock);
      return;
    }

    // Type assertion for dockObject
    const dock = dockObject as THREE.Object3D;

    // Remove any existing vessel for this visit
    const existingVessel = this.sceneManager.scene.getObjectByName(`vessel_${visit.notificationId}`);
    if (existingVessel) {
      this.objectPicker.removeObject(visit.notificationId);
      this.sceneManager.scene.remove(existingVessel);
    }

    // Create vessel group using unified method
    const vesselGroup = this.createVesselGroup(visit);

    // Calculate positions and rotations for realistic docking maneuver
    const dockPos = dock.position.clone();

    // Get dock's length direction (X-axis - the long side where vessels berth)
    const dockLength = new THREE.Vector3(1, 0, 0);
    dockLength.applyEuler(dock.rotation);

    // Get dock's width direction (Z-axis - perpendicular to berth, pointing to sea)
    const dockWidth = new THREE.Vector3(0, 0, 1);
    dockWidth.applyEuler(dock.rotation);

    // Start position - far away from dock, approaching from the sea at an angle
    const startPosition = dockPos.clone()
      .add(dockWidth.clone().multiplyScalar(200)) // 200 units away from dock
      .add(dockLength.clone().multiplyScalar(-50)); // Offset along length for angled approach

    // Final position - vessel berthed alongside the dock (close, parallel to long side)
    // Position vessel 25 units away from dock center (well berthed with safe distance)
    const finalPosition = dockPos.clone()
      .add(dockWidth.clone().multiplyScalar(25)); // 25 units from dock - well berthed

    // Initial rotation - vessel pointing towards the dock (bow facing dock)
    const directionToDock = new THREE.Vector3()
      .subVectors(dockPos, startPosition)
      .normalize();
    const startRotation = Math.atan2(directionToDock.x, directionToDock.z);

    // Final rotation - parallel to dock's length (the long side)
    const finalRotation = Math.atan2(dockLength.x, dockLength.z);

    // Set initial position and rotation
    vesselGroup.position.copy(startPosition);
    vesselGroup.rotation.y = startRotation; // Initially pointing at dock

    // Add to scene
    this.sceneManager.scene.add(vesselGroup);

    // Register vessel as pickable object (US 4.2.2)
    this.objectPicker.registerObject({
      type: 'vessel',
      id: visit.notificationId,
      name: visit.vesselName || visit.vesselIMO,
      mesh: vesselGroup,
      data: visit
    });

    // Add label
    this.addVesselLabel(vesselGroup, visit.vesselName || visit.vesselIMO);

    // Start cinematic camera to follow the vessel during arrival
    this.startCinematicCamera(vesselGroup, dockPos, 'arrival');

    console.log('🚢 Vessel approaching dock:', visit.assignedDock);
    console.log('  Dock position:', dockPos);
    console.log('  Dock length vector (long side):', dockLength);
    console.log('  Dock width vector (to sea):', dockWidth);
    console.log('  Start position (angled approach):', startPosition);
    console.log('  Final position (berthed):', finalPosition);
    console.log('  Start rotation (pointing at dock):', startRotation);
    console.log('  Final rotation (parallel to dock):', finalRotation);

    // Animate vessel approaching and docking with rotation
    const duration = 12000; // 12 seconds for more realistic maneuver
    const startTime = Date.now();

    const animateApproach = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Ease in-out for smooth movement
      const eased = progress < 0.5
        ? 2 * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;

      // Update vessel position
      vesselGroup.position.lerpVectors(startPosition, finalPosition, eased);

      // Update vessel rotation - gradually turn to be parallel to dock
      // Start turning more aggressively in the second half of the approach
      const rotationProgress = progress < 0.5 ? progress * 0.3 : 0.15 + (progress - 0.5) * 1.7;
      const currentRotation = THREE.MathUtils.lerp(startRotation, finalRotation, Math.min(rotationProgress, 1));
      vesselGroup.rotation.y = currentRotation;

      if (progress < 1) {
        requestAnimationFrame(animateApproach);
      } else {
        console.log('✓ Vessel docked at:', visit.assignedDock);
        console.log('  Final position:', vesselGroup.position);
        console.log('  Final rotation:', vesselGroup.rotation.y);
        // Stop camera follow after docking is complete
        this.stopCameraFollow();

        // Transition to Waiting status after docking (US 4.2.4)
        this.updateVesselVisualStatus(visit.notificationId, VesselOperationalStatus.WAITING);
      }
    };

    animateApproach();
  }

  /**
   * Create a vessel 3D group
   */
  private createVesselGroup(visit: VesselVisitDto): THREE.Group {
    const vesselGroup = new THREE.Group();
    vesselGroup.name = `vessel_${visit.notificationId}`;
    vesselGroup.userData['visitId'] = visit.notificationId;
    vesselGroup.userData['vesselName'] = visit.vesselName || visit.vesselIMO;

    // Hull (main body)
    const hullGeometry = new THREE.BoxGeometry(18, 6, 50);
    const hullMaterial = new THREE.MeshStandardMaterial({
      color: 0xc0392b,
      metalness: 0.4,
      roughness: 0.6
    });
    const hull = new THREE.Mesh(hullGeometry, hullMaterial);
    hull.name = 'hull';
    hull.position.y = 3;
    vesselGroup.add(hull);

    // Deck (top part)
    const deckGeometry = new THREE.BoxGeometry(16, 2, 48);
    const deckMaterial = new THREE.MeshStandardMaterial({
      color: 0xecf0f1,
      metalness: 0.2,
      roughness: 0.8
    });
    const deck = new THREE.Mesh(deckGeometry, deckMaterial);
    deck.name = 'deck';
    deck.position.y = 7;
    vesselGroup.add(deck);

    // Bridge/Superstructure
    const bridgeGeometry = new THREE.BoxGeometry(10, 8, 12);
    const bridgeMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.1,
      roughness: 0.7
    });
    const bridge = new THREE.Mesh(bridgeGeometry, bridgeMaterial);
    bridge.name = 'bridge';
    bridge.position.set(0, 12, -15);
    vesselGroup.add(bridge);

    // Funnel/Chimney
    const funnelGeometry = new THREE.CylinderGeometry(2, 2.5, 6, 8);
    const funnelMaterial = new THREE.MeshStandardMaterial({
      color: 0xe74c3c,
      metalness: 0.3,
      roughness: 0.6
    });
    const funnel = new THREE.Mesh(funnelGeometry, funnelMaterial);
    funnel.name = 'funnel';
    funnel.position.set(0, 19, -15);
    vesselGroup.add(funnel);

    // Bow (front pointed part)
    const bowGeometry = new THREE.ConeGeometry(9, 15, 4);
    const bowMaterial = new THREE.MeshStandardMaterial({
      color: 0xc0392b,
      metalness: 0.4,
      roughness: 0.6
    });
    const bow = new THREE.Mesh(bowGeometry, bowMaterial);
    bow.name = 'bow';
    bow.position.set(0, 3, 32);
    bow.rotation.x = Math.PI / 2;
    vesselGroup.add(bow);

    // Add Status Indicator (US 4.2.4)
    const indicatorGeometry = new THREE.SphereGeometry(3, 16, 16);
    const indicatorMaterial = new THREE.MeshStandardMaterial({
      color: 0xffa500, // Default Waiting
      emissive: 0xffa500,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.9
    });
    const indicator = new THREE.Mesh(indicatorGeometry, indicatorMaterial);
    indicator.name = 'StatusIndicator';
    indicator.position.y = 40; // Above the ship, high enough to clear labels
    indicator.userData['pulsePhase'] = Math.random() * Math.PI * 2;
    vesselGroup.add(indicator);

    // Initial status check
    const statusInfo = this.vesselStatusService.getVesselStatus(visit.notificationId);
    if (statusInfo) {
      const config = VESSEL_STATUS_CONFIGS[statusInfo.status];
      indicatorMaterial.color.setHex(config.color);
      indicatorMaterial.emissive.setHex(config.color);
    }

    return vesselGroup;
  }

  /**
   * Show a vessel already docked (instantaneous, no animation)
   */
  private showVesselDocked(visit: VesselVisitDto): void {
    if (!this.portInfrastructure) {
      console.warn('Port infrastructure not loaded');
      return;
    }

    // Find the dock
    let dockObject: THREE.Object3D | null = null;
    this.portInfrastructure.object.traverse((child: THREE.Object3D) => {
      if (child.userData['id'] === visit.assignedDock || child.name === visit.assignedDock) {
        dockObject = child;
      }
    });

    if (!dockObject) {
      console.warn('Dock not found:', visit.assignedDock);
      return;
    }

    const dock = dockObject as THREE.Object3D;

    // Remove any existing vessel for this visit
    const existingVessel = this.sceneManager.scene.getObjectByName(`vessel_${visit.notificationId}`);
    if (existingVessel) {
      this.objectPicker.removeObject(visit.notificationId);
      this.sceneManager.scene.remove(existingVessel);
    }

    // Create vessel group
    const vesselGroup = this.createVesselGroup(visit);

    // Calculate docked position
    const dockPos = dock.position.clone();
    const dockLength = new THREE.Vector3(1, 0, 0);
    dockLength.applyEuler(dock.rotation);
    const dockWidth = new THREE.Vector3(0, 0, 1);
    dockWidth.applyEuler(dock.rotation);

    // Position vessel already berthed
    const dockedPosition = dockPos.clone().add(dockWidth.clone().multiplyScalar(40));
    const dockedRotation = Math.atan2(dockLength.x, dockLength.z);

    vesselGroup.position.copy(dockedPosition);
    vesselGroup.rotation.y = dockedRotation;

    // Add to scene
    this.sceneManager.scene.add(vesselGroup);

    // Register vessel as pickable object (US 4.2.2)
    this.objectPicker.registerObject({
      type: 'vessel',
      id: visit.notificationId,
      name: visit.vesselName || visit.vesselIMO,
      mesh: vesselGroup,
      data: visit
    });

    // Add label
    this.addVesselLabel(vesselGroup, visit.vesselName || visit.vesselIMO);

    // Focus camera on the docked vessel (smooth transition)
    this.focusCameraOnVessel(vesselGroup, dockPos);

    console.log('🚢 Vessel spawned docked at:', visit.assignedDock);
  }

  /**
   * Focus camera on a vessel with smooth horizontal movement
   * US 4.2.2: Camera moves horizontally to focus on the center of the selected element
   * Maintains current viewing angle
   */
  private focusCameraOnVessel(vessel: THREE.Object3D, _dockPos: THREE.Vector3): void {
    if (!this.camera || !this.camera.object) return;

    const vesselPos = vessel.position.clone();
    vesselPos.y += 5; // Look at vessel center

    // Get current camera direction to maintain viewing angle
    const currentPos = this.camera.object.position.clone();
    const currentTarget = this.camera.controls ? this.camera.controls.target.clone() : new THREE.Vector3(0, 0, 0);
    const currentDirection = currentPos.clone().sub(currentTarget).normalize();
    const currentDistance = currentPos.distanceTo(currentTarget);

    // Use appropriate distance for vessel viewing
    const viewDistance = Math.max(currentDistance, 100);

    // Calculate new camera position maintaining current viewing angle
    const targetCameraPos = vesselPos.clone().add(currentDirection.multiplyScalar(viewDistance));

    // Ensure camera is above ground
    if (targetCameraPos.y < 25) targetCameraPos.y = 25;

    const startPos = this.camera.object.position.clone();
    const startTarget = currentTarget.clone();
    const duration = 1200;
    const startTime = Date.now();

    const animateCameraFocus = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // Ease out cubic

      // Smoothly move camera position
      this.camera.object.position.lerpVectors(startPos, targetCameraPos, eased);

      // Smoothly move orbit controls target to vessel
      if (this.camera.controls) {
        this.camera.controls.target.lerpVectors(startTarget, vesselPos, eased);
        this.camera.controls.update();
      }

      if (progress < 1) {
        requestAnimationFrame(animateCameraFocus);
      }
    };

    animateCameraFocus();
  }

  /**
   * Animate vessel departing from the dock
   */
  private animateVesselDeparture(visit: VesselVisitDto): void {
    if (!this.portInfrastructure) {
      console.warn('Port infrastructure not loaded');
      return;
    }

    // Find the vessel (should already be docked)
    const vesselGroup = this.sceneManager.scene.getObjectByName(`vessel_${visit.notificationId}`) as THREE.Group;
    if (!vesselGroup) {
      console.warn('Vessel not found for departure animation');
      return;
    }

    // Find the dock
    let dockObject: THREE.Object3D | null = null;
    this.portInfrastructure.object.traverse((child: THREE.Object3D) => {
      if (child.userData['id'] === visit.assignedDock || child.name === visit.assignedDock) {
        dockObject = child;
      }
    });

    if (!dockObject) {
      console.warn('Dock not found:', visit.assignedDock);
      return;
    }

    const dock = dockObject as THREE.Object3D;

    // Calculate departure positions
    const dockPos = dock.position.clone();

    // Get dock's width direction (Z-axis - perpendicular to berth, pointing to sea)
    const dockWidth = new THREE.Vector3(0, 0, 1);
    dockWidth.applyEuler(dock.rotation);

    // Get dock's length direction for rotation
    const dockLength = new THREE.Vector3(1, 0, 0);
    dockLength.applyEuler(dock.rotation);

    // Start position - current vessel position (already docked)
    const startPosition = vesselGroup.position.clone();
    const startRotation = vesselGroup.rotation.y;

    // End position - vessel far away at sea (perpendicular to dock)
    const endPosition = dockPos.clone()
      .add(dockWidth.clone().multiplyScalar(500)); // 500 units away - far at sea

    // Final rotation - pointing away from dock (perpendicular departure)
    const finalRotation = Math.atan2(dockWidth.x, dockWidth.z);

    // Start cinematic camera to follow the vessel during departure
    this.startCinematicCamera(vesselGroup, dockPos, 'departure');

    console.log('🚢 Vessel departing from dock:', visit.assignedDock);
    console.log('  Start position (berthed):', startPosition);
    console.log('  End position (far at sea):', endPosition);
    console.log('  Start rotation (parallel):', startRotation);
    console.log('  Final rotation (perpendicular):', finalRotation);

    // Transition to Departing status (US 4.2.4)
    this.updateVesselVisualStatus(visit.notificationId, VesselOperationalStatus.DEPARTING);

    // Animate vessel departure with rotation
    const duration = 15000; // 15 seconds for longer departure
    const startTime = Date.now();

    const animateDeparture = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Ease in for smooth departure
      const eased = progress * progress;

      // Update vessel position - moving away from dock perpendicularly
      vesselGroup.position.lerpVectors(startPosition, endPosition, eased);

      // Update vessel rotation - turn to face away from dock
      // Rotate more in the first 30% of the journey
      const rotationProgress = progress < 0.3 ? progress * 3 : 0.9 + (progress - 0.3) * 0.14;
      const currentRotation = THREE.MathUtils.lerp(startRotation, finalRotation, Math.min(rotationProgress, 1));
      vesselGroup.rotation.y = currentRotation;

      if (progress < 1) {
        requestAnimationFrame(animateDeparture);
      } else {
        console.log('✓ Vessel departed from:', visit.assignedDock);
        console.log('  Final position:', vesselGroup.position);
        console.log('  Final rotation:', vesselGroup.rotation.y);

        // Stop camera follow after departure is complete
        this.stopCameraFollow();

        // Remove vessel after departure
        setTimeout(() => {
          this.sceneManager.scene.remove(vesselGroup);
          this.statusOverrides.delete(visit.notificationId);
        }, 2000);
      }
    };

    animateDeparture();
  }

  /**
   * Add a label to a vessel
   */
  private addVesselLabel(vessel: THREE.Group | THREE.Mesh, name: string): void {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return;

    canvas.width = 512;
    canvas.height = 128;

    // Background
    context.fillStyle = 'rgba(41, 128, 185, 0.9)'; // Blue background
    context.fillRect(0, 0, canvas.width, canvas.height);

    // Border
    context.strokeStyle = '#FFFFFF';
    context.lineWidth = 8;
    context.strokeRect(0, 0, canvas.width, canvas.height);

    // Text
    context.font = 'bold 56px Arial';
    context.fillStyle = '#FFFFFF';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(name, canvas.width / 2, canvas.height / 2);

    const texture = new THREE.CanvasTexture(canvas);
    const spriteMaterial = new THREE.SpriteMaterial({ map: texture });
    const sprite = new THREE.Sprite(spriteMaterial);
    sprite.scale.set(40, 10, 1);
    sprite.position.set(0, 25, 0); // Higher position
    sprite.name = 'VesselLabel';

    vessel.add(sprite);
  }

  /**
   * Focus camera on a specific dock
   */
  private focusOnDock(dockId: string): void {
    if (!this.portInfrastructure) {
      console.warn('Port infrastructure not loaded yet');
      return;
    }

    console.log('Looking for dock:', dockId);
    console.log('Available docks:', Array.from(this.portInfrastructure.docks.keys()));

    // Try to find dock in the docks map first
    let dockObject: THREE.Object3D | null = null;

    if (this.portInfrastructure.docks.has(dockId)) {
      dockObject = this.portInfrastructure.docks.get(dockId)!;
      console.log('Found dock in docks map:', dockId);
    } else {
      // Search in all children recursively as fallback
      this.portInfrastructure.object.traverse((child: THREE.Object3D) => {
        if (child.userData['id'] === dockId || child.name === dockId) {
          dockObject = child;
          console.log('Found dock in scene traverse:', dockId);
        }
      });
    }

    if (dockObject !== null) {
      const obj = dockObject as THREE.Object3D;
      console.log('Focusing on dock:', dockId, 'at position:', obj.position);

      const dockPosition = obj.position.clone();

      // Calculate camera position relative to dock
      // Position camera to have a good view of the docking area
      const cameraOffset = new THREE.Vector3(100, 80, 100);
      const targetPosition = dockPosition.clone().add(cameraOffset);

      if (this.camera && this.camera.object) {
        // Smooth transition
        const startPos = this.camera.object.position.clone();
        const duration = 2000; // 2 seconds
        const startTime = Date.now();

        const animate = () => {
          const elapsed = Date.now() - startTime;
          const progress = Math.min(elapsed / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3); // Ease out cubic

          this.camera.object.position.lerpVectors(startPos, targetPosition, eased);
          this.camera.object.lookAt(dockPosition);

          if (progress < 1) {
            requestAnimationFrame(animate);
          }
        };

        animate();
      }
    } else {
      console.error('Dock not found:', dockId);
      console.error('Available docks:', Array.from(this.portInfrastructure.docks.keys()));
    }
  }

  /**
   * Load vessel visits from API
   */
  private loadVesselVisits(): void {
    this.visualizationApi.getApprovedVesselVisits().subscribe({
      next: (visits) => {
        this.vesselVisits = visits;
        this.checkedVisits = true;
        console.log('Loaded vessel visits:', visits.length);
      },
      error: (error) => {
        console.error('Failed to load vessel visits:', error);
        this.checkedVisits = true;
      }
    });
  }

  /**
   * Load texture configurations from backend
   */
  private loadTextureConfigurations(): void {
    console.log('Loading texture configurations from backend...');
    this.visualizationApi.getTextureConfigurations().subscribe({
      next: (configs) => {
        this.textureConfigs = configs;
        console.log('Loaded texture configurations:', configs.size);

        // Apply textures to existing objects if they're already loaded
        if (this.portInfrastructure) {
          this.applyTexturesToScene();
        }
      },
      error: (error) => {
        console.error('Failed to load texture configurations:', error);
      }
    });
  }

  /**
   * Apply textures to all objects in the scene
   */
  private async applyTexturesToScene(): Promise<void> {
    if (this.textureConfigs.size === 0) {
      console.warn('No texture configurations loaded');
      return;
    }

    const textureManager = new TextureManager();

    // Apply textures to docks
    if (this.portInfrastructure && this.portInfrastructure.docks) {
      const dockConfig = this.textureConfigs.get('dock');
      if (dockConfig) {
        console.log('Applying dock textures...');
        for (const [dockId, dockGroup] of this.portInfrastructure.docks) {
          dockGroup.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              textureManager.applyTexturesToMesh(child, dockConfig);
            }
          });
        }
      }
    }

    // Apply textures to vessels
    if (this.vessels) {
      const vesselConfig = this.textureConfigs.get('vessel');
      if (vesselConfig) {
        console.log('Applying vessel textures...');
        this.vessels.object.traverse((child) => {
          if (child instanceof THREE.Mesh && child.name.includes('hull')) {
            textureManager.applyTexturesToMesh(child, vesselConfig);
          }
        });
      }
    }

    // Apply textures to cranes
    if (this.cranesGroup) {
      const craneConfig = this.textureConfigs.get('crane');
      if (craneConfig) {
        console.log('Applying crane textures...');
        this.cranesGroup.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            textureManager.applyTexturesToMesh(child, craneConfig);
          }
        });
      }
    }

    console.log('Textures applied to scene');
  }

  /**
   * Apply textures to a vessel group
   */
  private applyVesselTextures(vesselGroup: THREE.Group): void {
    if (this.textureConfigs.size === 0) {
      return; // Textures not loaded yet
    }

    const vesselConfig = this.textureConfigs.get('vessel');
    if (!vesselConfig) {
      return; // No vessel texture config
    }

    const textureManager = new TextureManager();

    // Apply textures to hull, deck, bridge, bow
    vesselGroup.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const meshName = child.name.toLowerCase();

        // Apply textures based on mesh name
        if (meshName.includes('hull') || meshName.includes('bow')) {
          // Hull and bow get metal/painted texture
          textureManager.applyTexturesToMesh(child, vesselConfig);
        } else if (meshName.includes('deck')) {
          // Deck gets a different treatment (optional - can use same config)
          textureManager.applyTexturesToMesh(child, vesselConfig);
        } else if (meshName.includes('bridge') || meshName.includes('funnel')) {
          // Bridge and funnel get textures too
          textureManager.applyTexturesToMesh(child, vesselConfig);
        }
      }
    });

    console.log('✓ Applied textures to vessel:', vesselGroup.name);
  }

  /**
   * Clear all cargo animations and objects
   */
  private clearCargoAnimations(): void {
    // Remove trucks
    this.cargoTrucks.forEach(truck => {
      this.sceneManager.scene.remove(truck);
    });
    this.cargoTrucks = [];

    // Remove containers
    this.cargoContainers.forEach((containers, yardId) => {
      containers.forEach(container => {
        this.sceneManager.scene.remove(container);
      });
    });
    this.cargoContainers.clear();
  }

  /**
   * Start cargo unloading animation from vessel to container yard
   */
  private startCargoUnloading(visit: VesselVisitDto): void {
    console.log('🚛 Starting cargo unloading for:', visit.vesselName || visit.vesselIMO);

    // Find the vessel
    const vessel = this.sceneManager.scene.getObjectByName(`vessel_${visit.notificationId}`);
    if (!vessel) {
      console.warn('Vessel not found for cargo unloading');
      return;
    }

    // Find the dock
    const dock = this.portInfrastructure.getDock(visit.assignedDock);
    if (!dock) {
      console.warn('Dock not found for cargo unloading');
      return;
    }

    // Find nearest container yard (simplified - use first available)
    const yardId = Array.from(this.portInfrastructure.containerYards.keys())[0];
    const yard = this.portInfrastructure.getContainerYard(yardId);

    if (!yard) {
      console.warn('No container yard available');
      return;
    }

    // Create and animate trucks carrying cargo
    const numTrucks = Math.min(5, Math.ceil((visit.cargoVolume || 100) / 20)); // 1 truck per 20 TEU

    for (let i = 0; i < numTrucks; i++) {
      setTimeout(() => {
        this.animateTruck(vessel.position, yard.position, yardId, i);
      }, i * 3000); // Stagger trucks by 3 seconds
    }
  }

  /**
   * Start cargo loading animation from container yard to vessel (for departure)
   */
  private startCargoLoading(visit: VesselVisitDto): void {
    console.log('🚛 Starting cargo loading for departure:', visit.vesselName || visit.vesselIMO);

    // Find the dock
    const dock = this.portInfrastructure.getDock(visit.assignedDock);
    if (!dock) {
      console.warn('Dock not found for cargo loading');
      return;
    }

    // Calculate vessel position (where it will be docked)
    const dockPos = dock.position.clone();
    const dockWidth = new THREE.Vector3(0, 0, 1);
    dockWidth.applyEuler(dock.rotation);
    const vesselPosition = dockPos.clone().add(dockWidth.clone().multiplyScalar(25));

    // Find nearest warehouse (use first available)
    const warehouseId = Array.from(this.portInfrastructure.warehouses.keys())[0];
    const warehouse = this.portInfrastructure.getWarehouse(warehouseId);

    if (!warehouse) {
      console.warn('No warehouse available, falling back to container yard');

      // Fallback to container yard if no warehouse
      const yardId = Array.from(this.portInfrastructure.containerYards.keys())[0];
      const yard = this.portInfrastructure.getContainerYard(yardId);

      if (!yard) {
        console.warn('No storage area available');
        return;
      }

      // Spawn containers at yard
      const numTrucks = Math.min(5, Math.ceil((visit.cargoVolume || 100) / 20));
      for (let i = 0; i < numTrucks; i++) {
        this.spawnContainerAtYard(yardId, i);
      }

      // Animate trucks from yard
      for (let i = 0; i < numTrucks; i++) {
        setTimeout(() => {
          this.animateTruckLoading(yard.position, vesselPosition, yardId, i, false);
        }, i * 2000);
      }
      return;
    }

    // Create and animate trucks carrying cargo from warehouse to vessel
    // No need to spawn visible containers - they're inside the warehouse
    const numTrucks = Math.min(5, Math.ceil((visit.cargoVolume || 100) / 20)); // 1 truck per 20 TEU

    console.log(`🚛 Dispatching ${numTrucks} trucks from warehouse: ${warehouseId}`);

    for (let i = 0; i < numTrucks; i++) {
      setTimeout(() => {
        this.animateTruckLoading(warehouse.position, vesselPosition, warehouseId, i, true);
      }, i * 2000); // Stagger trucks by 2 seconds
    }
  }

  /**
   * Animate a truck carrying cargo from warehouse/yard to vessel (for loading/departure)
   */
  private animateTruckLoading(fromPos: THREE.Vector3, toPos: THREE.Vector3, storageId: string, truckIndex: number, isWarehouse: boolean): void {
    // Create truck
    const truck = this.createTruck();
    truck.position.copy(fromPos);
    this.sceneManager.scene.add(truck);
    this.cargoTrucks.push(truck);

    // Animate truck movement
    const duration = 6000; // 6 seconds
    const startTime = Date.now();
    const startPos = fromPos.clone();
    const endPos = toPos.clone();

    const animateTruckMovement = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Ease in-out
      const eased = progress < 0.5
        ? 2 * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;

      truck.position.lerpVectors(startPos, endPos, eased);

      // Rotate truck to face direction of movement
      const direction = new THREE.Vector3().subVectors(endPos, startPos).normalize();
      truck.rotation.y = Math.atan2(direction.x, direction.z);

      if (progress < 1) {
        requestAnimationFrame(animateTruckMovement);
      } else {
        // Truck arrived at vessel
        // Only remove containers from yard (not warehouse - they're inside)
        if (!isWarehouse) {
          this.removeContainerFromYard(storageId, truckIndex);
        }

        // Remove truck after a short delay
        setTimeout(() => {
          this.sceneManager.scene.remove(truck);
          const index = this.cargoTrucks.indexOf(truck);
          if (index > -1) {
            this.cargoTrucks.splice(index, 1);
          }
        }, 1000);
      }
    };

    animateTruckMovement();
  }

  /**
   * Remove a container from the yard
   */
  private removeContainerFromYard(yardId: string, index: number): void {
    const containers = this.cargoContainers.get(yardId);
    if (!containers || containers.length === 0) return;

    // Find and remove the container
    const containerIndex = containers.findIndex(c => c.userData['index'] === index);
    if (containerIndex !== -1) {
      const container = containers[containerIndex];
      this.sceneManager.scene.remove(container);
      containers.splice(containerIndex, 1);

      console.log('✓ Container removed from yard:', yardId);
    }
  }

  /**
   * Animate a truck carrying cargo from vessel to yard
   */
  private animateTruck(fromPos: THREE.Vector3, toPos: THREE.Vector3, yardId: string, truckIndex: number): void {
    // Create truck
    const truck = this.createTruck();
    truck.position.copy(fromPos);
    this.sceneManager.scene.add(truck);
    this.cargoTrucks.push(truck);

    // Animate truck movement
    const duration = 8000; // 8 seconds
    const startTime = Date.now();
    const startPos = fromPos.clone();
    const endPos = toPos.clone();

    const animateTruckMovement = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Ease in-out
      const eased = progress < 0.5
        ? 2 * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;

      truck.position.lerpVectors(startPos, endPos, eased);

      // Rotate truck to face direction of movement
      const direction = new THREE.Vector3().subVectors(endPos, startPos).normalize();
      truck.rotation.y = Math.atan2(direction.x, direction.z);

      if (progress < 1) {
        requestAnimationFrame(animateTruckMovement);
      } else {
        // Truck arrived - spawn container at yard
        this.spawnContainerAtYard(yardId, truckIndex);

        // Remove truck after a short delay
        setTimeout(() => {
          this.sceneManager.scene.remove(truck);
          const index = this.cargoTrucks.indexOf(truck);
          if (index > -1) {
            this.cargoTrucks.splice(index, 1);
          }
        }, 1000);
      }
    };

    animateTruckMovement();
  }

  /**
   * Create a simple truck 3D model
   */
  private createTruck(): THREE.Group {
    const truck = new THREE.Group();
    truck.name = 'CargoTruck';

    // Truck body
    const bodyGeometry = new THREE.BoxGeometry(4, 3, 8);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: 0xff6600,
      metalness: 0.3,
      roughness: 0.7
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 2;
    truck.add(body);

    // Cargo container on truck
    const cargoGeometry = new THREE.BoxGeometry(3.5, 2.5, 7);
    const cargoMaterial = new THREE.MeshStandardMaterial({
      color: 0x2196f3,
      metalness: 0.4,
      roughness: 0.6
    });
    const cargo = new THREE.Mesh(cargoGeometry, cargoMaterial);
    cargo.position.y = 4.5;
    truck.add(cargo);

    return truck;
  }

  /**
   * Spawn a container at the yard
   */
  private spawnContainerAtYard(yardId: string, index: number): void {
    const yard = this.portInfrastructure.getContainerYard(yardId);
    if (!yard) return;

    // Create container
    const container = this.createContainer(index);

    // Position container in yard (grid layout)
    const row = Math.floor(index / 5);
    const col = index % 5;
    container.position.set(
      yard.position.x + (col - 2) * 8,
      yard.position.y + 3,
      yard.position.z + (row - 2) * 8
    );

    // Store cargo info in userData
    container.userData['cargoType'] = 'Containers';
    container.userData['cargoVolume'] = 20; // TEU
    container.userData['yardId'] = yardId;
    container.userData['index'] = index;

    this.sceneManager.scene.add(container);

    // Store in map
    if (!this.cargoContainers.has(yardId)) {
      this.cargoContainers.set(yardId, []);
    }
    this.cargoContainers.get(yardId)!.push(container);

    // Register as clickable
    this.objectPicker.registerObject({
      type: 'container',
      id: `${yardId}_container_${index}`,
      name: `Container ${index + 1}`,
      mesh: container,
      data: container.userData
    });

    console.log('✓ Container spawned at yard:', yardId);
  }

  /**
   * Create a container 3D model
   */
  private createContainer(index: number): THREE.Group {
    const container = new THREE.Group();
    container.name = `Container_${index}`;

    // Container box
    const geometry = new THREE.BoxGeometry(6, 6, 12);
    const colors = [0x2196f3, 0xf44336, 0x4caf50, 0xffc107, 0x9c27b0];
    const color = colors[index % colors.length];

    const material = new THREE.MeshStandardMaterial({
      color: color,
      metalness: 0.5,
      roughness: 0.5
    });
    const box = new THREE.Mesh(geometry, material);
    box.castShadow = true;
    box.receiveShadow = true;
    container.add(box);

    return container;
  }

  /**
   * Update scene lighting based on time of day
   */
  private updateSceneLighting(dateTime: string): void {
    const date = new Date(dateTime);
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const timeInHours = hours + minutes / 60;

    console.log(`🌅 Updating lighting for time: ${hours}:${minutes.toString().padStart(2, '0')}`);

    // Calculate lighting parameters based on time of day
    let ambientIntensity: number;
    let directionalIntensity: number;
    let skyColor: number;
    let fogColor: number;
    let fogDensity: number;

    if (timeInHours >= 6 && timeInHours < 8) {
      // Dawn (6:00 - 8:00) - Sunrise
      const progress = (timeInHours - 6) / 2;
      ambientIntensity = 0.8 + progress * 0.7; // 0.8 -> 1.5
      directionalIntensity = 0.6 + progress * 0.4; // 0.6 -> 1.0
      skyColor = this.lerpColor(0xff6b35, 0x87ceeb, progress); // Orange -> Sky blue
      fogColor = this.lerpColor(0xff8c69, 0xb0c4de, progress);
      fogDensity = 0.0003;
      console.log('  Time of day: Dawn/Sunrise 🌅');
    } else if (timeInHours >= 8 && timeInHours < 18) {
      // Day (8:00 - 18:00) - Full daylight
      ambientIntensity = 1.5;
      directionalIntensity = 1.0;
      skyColor = 0x87ceeb; // Sky blue
      fogColor = 0xb0c4de; // Light steel blue
      fogDensity = 0.0001;
      console.log('  Time of day: Day ☀️');
    } else if (timeInHours >= 18 && timeInHours < 20) {
      // Dusk (18:00 - 20:00) - Sunset
      const progress = (timeInHours - 18) / 2;
      ambientIntensity = 1.5 - progress * 0.9; // 1.5 -> 0.6
      directionalIntensity = 1.0 - progress * 0.6; // 1.0 -> 0.4
      skyColor = this.lerpColor(0x87ceeb, 0xff6347, progress); // Sky blue -> Tomato red
      fogColor = this.lerpColor(0xb0c4de, 0xff7f50, progress);
      fogDensity = 0.0003;
      console.log('  Time of day: Dusk/Sunset 🌇');
    } else {
      // Night (20:00 - 6:00) - Dark
      ambientIntensity = 0.4;
      directionalIntensity = 0.2;
      skyColor = 0x0a1929; // Very dark blue
      fogColor = 0x1a2332; // Dark blue-gray
      fogDensity = 0.0005;
      console.log('  Time of day: Night 🌙');
    }

    // Update ambient light
    if (this.lights && this.lights.object) {
      const ambientLightObj = this.lights.object.children.find(
        child => child instanceof THREE.AmbientLight
      ) as THREE.AmbientLight;

      if (ambientLightObj) {
        ambientLightObj.intensity = ambientIntensity;
        console.log(`  Ambient intensity: ${ambientIntensity.toFixed(2)}`);
      }
    }

    // Update directional light (sun)
    if (this.lights && this.lights.object) {
      const directionalLightObj = this.lights.object.children.find(
        child => child instanceof THREE.DirectionalLight
      ) as THREE.DirectionalLight;

      if (directionalLightObj) {
        directionalLightObj.intensity = directionalIntensity;

        // Adjust sun position based on time
        const sunAngle = ((timeInHours - 6) / 12) * Math.PI; // 6am = 0, 6pm = PI
        const sunHeight = Math.sin(sunAngle) * 100;
        const sunDistance = Math.cos(sunAngle) * 100;

        if (timeInHours >= 6 && timeInHours < 18) {
          directionalLightObj.position.set(sunDistance, Math.max(sunHeight, 20), 50);
        } else {
          // Moon position at night
          directionalLightObj.position.set(-50, 50, 50);
        }

        console.log(`  Directional intensity: ${directionalIntensity.toFixed(2)}`);
      }
    }

    // Update scene background color
    this.sceneManager.scene.background = new THREE.Color(skyColor);
    console.log(`  Sky color: #${skyColor.toString(16).padStart(6, '0')}`);

    // Update fog
    this.sceneManager.scene.fog = new THREE.FogExp2(fogColor, fogDensity);

    // Update ocean water color based on time
    if (this.ocean) {
      let waterColor: number;
      if (timeInHours >= 6 && timeInHours < 8) {
        // Dawn - orange tint
        waterColor = 0x003a2f;
      } else if (timeInHours >= 8 && timeInHours < 18) {
        // Day - blue
        waterColor = 0x001e0f;
      } else if (timeInHours >= 18 && timeInHours < 20) {
        // Dusk - purple tint
        waterColor = 0x1a0f2e;
      } else {
        // Night - very dark
        waterColor = 0x000a0f;
      }

      // Update ocean material color
      if (this.ocean.object && this.ocean.object instanceof THREE.Mesh) {
        const material = this.ocean.object.material as any;
        if (material.uniforms && material.uniforms.waterColor) {
          material.uniforms.waterColor.value = new THREE.Color(waterColor);
        }
      }
    }

    console.log('✓ Scene lighting updated');
  }

  /**
   * Linear interpolation between two colors
   */
  private lerpColor(color1: number, color2: number, t: number): number {
    const c1 = new THREE.Color(color1);
    const c2 = new THREE.Color(color2);
    c1.lerp(c2, t);
    return c1.getHex();
  }

  /**
   * Create forest landscape behind port (same width as ocean)
   */
  private createForestLandscape(): void {
    console.log('🌲 Creating forest landscape behind port...');

    const textureLoader = new THREE.TextureLoader();

    // Create terrain same width as ocean (6000) for larger port
    const terrainWidth = 6000; // Same as ocean width
    const terrainDepth = 2400; // Deep (doubled for larger port)
    const terrainGeometry = new THREE.PlaneGeometry(terrainWidth, terrainDepth, 40, 30);

    // Load grass texture
    const grassTexture = textureLoader.load('https://threejs.org/examples/textures/terrain/grasslight-big.jpg');
    grassTexture.wrapS = THREE.RepeatWrapping;
    grassTexture.wrapT = THREE.RepeatWrapping;
    grassTexture.repeat.set(180, 80);

    const terrainMaterial = new THREE.MeshStandardMaterial({
      map: grassTexture,
      color: 0x4a7c3a, // Forest green
      roughness: 0.9,
      metalness: 0.0
    });

    const terrain = new THREE.Mesh(terrainGeometry, terrainMaterial);
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.set(0, -2, -1700); // Behind port (adjusted for larger port)
    terrain.receiveShadow = false;
    this.sceneManager.addObject(terrain);

    // Create trees behind port
    this.createTrees();

    console.log('✓ Forest landscape created behind port (same width as ocean)');
  }

  /**
   * Create trees behind port (same width as ocean)
   */
  private createTrees(): void {
    const treeGroup = new THREE.Group();
    treeGroup.name = 'Forest';

    // Forest area same width as ocean (6000 / 2 = 3000 on each side)
    const forestArea = {
      xMin: -3000,  // Same as ocean width
      xMax: 3000,   // Same as ocean width
      zMin: -2800,  // Far back (doubled)
      zMax: -600    // Just behind port (adjusted)
    };

    // Calculate number of trees
    const areaWidth = forestArea.xMax - forestArea.xMin;
    const areaDepth = forestArea.zMax - forestArea.zMin;
    const numTrees = Math.floor((areaWidth * areaDepth) / 100700); // Sparse for performance

    let treeCount = 0;

    for (let i = 0; i < numTrees; i++) {
      const x = forestArea.xMin + Math.random() * areaWidth;
      const z = forestArea.zMin + Math.random() * areaDepth;

      const tree = this.createTree();
      tree.position.set(x, -2, z);
      tree.rotation.y = Math.random() * Math.PI * 2;
      const scale = 0.8 + Math.random() * 0.4;
      tree.scale.set(scale, scale, scale);

      treeGroup.add(tree);
      treeCount++;
    }

    this.sceneManager.addObject(treeGroup);
    console.log(`✓ Created ${treeCount} trees behind port (same width as ocean)`);
  }

  /**
   * Create a single tree (trunk + foliage) - Optimized geometry
   */
  private createTree(): THREE.Group {
    const tree = new THREE.Group();

    // Trunk - simplified
    const trunkHeight = 15 + Math.random() * 10;
    const trunkRadius = 1 + Math.random() * 0.5;
    const trunkGeometry = new THREE.CylinderGeometry(trunkRadius, trunkRadius * 1.2, trunkHeight, 6); // Reduced segments
    const trunkMaterial = new THREE.MeshStandardMaterial({
      color: 0x4a3728,
      roughness: 0.9,
      metalness: 0.0
    });
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    trunk.position.y = trunkHeight / 2;
    trunk.castShadow = false; // Disabled for performance
    trunk.receiveShadow = false;
    tree.add(trunk);

    // Foliage - single cone for better performance
    const foliageColor = 0x2d5016;
    const foliageMaterial = new THREE.MeshStandardMaterial({
      color: foliageColor,
      roughness: 0.8,
      metalness: 0.0
    });

    // Single large foliage cone
    const foliageGeometry = new THREE.ConeGeometry(10, 20, 6); // Reduced segments
    const foliage = new THREE.Mesh(foliageGeometry, foliageMaterial);
    foliage.position.y = trunkHeight + 5;
    foliage.castShadow = false; // Disabled for performance
    foliage.receiveShadow = false;
    tree.add(foliage);

    return tree;
  }

  /**
   * Toggle the control panel collapsed state
   */
  toggleControlPanel(): void {
    this.controlPanelCollapsed = !this.controlPanelCollapsed;
  }
}
