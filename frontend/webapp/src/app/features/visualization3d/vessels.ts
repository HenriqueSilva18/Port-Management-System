import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { NotificationDto } from '../../api/models/notification-dto';
import { DockLayoutDto } from './models/port-layout.interface';
import { VesselOperationalStatus, VESSEL_STATUS_CONFIGS } from './models/vessel-status.enum';

/**
 * Animation states for vessels
 */
export enum VesselAnimationState {
  AT_SPAWN,
  ARRIVING,
  DOCKED,
  DEPARTING,
  GONE
}

/**
 * Vessel data interface - represents vessel information from notifications
 */
export interface VesselData {
  notification: NotificationDto;
  vesselIMO?: string;
  assignedDock?: string;
}

/**
 * Represents the saved state of a vessel.
 */
interface SavedVesselState {
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number; order: THREE.EulerOrder };
  animationState: VesselAnimationState;
}

/**
 * Vessels class manages 3D representations of vessels (ships) in the port.
 */
export class Vessels {
  public object: THREE.Group;
  public vessels: Map<string, THREE.Group>;
  public vesselNotifications: Map<string, NotificationDto>;
  private vesselAnimationState: Map<string, VesselAnimationState>;
  private vesselOperationalStatus: Map<string, VesselOperationalStatus>;
  private statusIndicators: Map<string, THREE.Mesh>;
  private dockLayouts: Map<string, DockLayoutDto>;
  private defaultAnchoragePosition: THREE.Vector3;

  private static vesselModelCache: THREE.Group | null = null;
  private static vesselModelLoading: Promise<THREE.Group> | null = null;

  private readonly SPAWN_POINT = new THREE.Vector3(1200, 7, 0);
  private readonly DEPART_POINT = new THREE.Vector3(-1200, 7, 0);
  private readonly ANIMATION_SPEED = 50;

  constructor(
    dockLayouts: Map<string, DockLayoutDto> = new Map(),
    defaultAnchoragePosition: THREE.Vector3 = new THREE.Vector3(100, 7, 100)
  ) {
    this.object = new THREE.Group();
    this.object.name = 'Vessels';
    this.vessels = new Map<string, THREE.Group>();
    this.vesselNotifications = new Map<string, NotificationDto>();
    this.vesselAnimationState = new Map<string, VesselAnimationState>();
    this.vesselOperationalStatus = new Map<string, VesselOperationalStatus>();
    this.statusIndicators = new Map<string, THREE.Mesh>();
    this.dockLayouts = dockLayouts;
    this.defaultAnchoragePosition = defaultAnchoragePosition;

    // Add event listener to save state before the page is unloaded
    window.addEventListener('beforeunload', () => this.saveVesselStates());
  }

  createVesselsFromNotifications(notifications: NotificationDto[]): number {
    const now = new Date();
    const savedStates = this.getAllSavedStates();

    const activeNotifications = notifications.filter(notification => {
      if (!notification.id) return false;

      // Keep the notification if the vessel was on screen before a refresh.
      if (savedStates && savedStates[notification.id]) {
        return true;
      }

      // Otherwise, only create new vessels if their departure time is in the future.
      if (!notification.expectedDeparture) return true;
      const departureTime = new Date(notification.expectedDeparture);
      return departureTime > now;
    });

    console.log(`Displaying ${activeNotifications.length} active vessel visits.`);

    activeNotifications.forEach(notification => {
      if (notification.id) {
        this.createVessel(notification);
      }
    });

    return this.vessels.size;
  }

  createVessel(notification: NotificationDto): THREE.Group | null {
    if (notification.assignedDock && !this.dockLayouts.has(notification.assignedDock)) {
      console.warn(`Skipping vessel: assigned dock "${notification.assignedDock}" not found.`);
      return null;
    }

    const vesselGroup = new THREE.Group();
    vesselGroup.name = `Vessel_${notification.id}`;

    const cargoVolume = notification.cargoVolume || 1000;
    const scale = Math.min(2.0, Math.max(0.5, cargoVolume / 1000));

    if (Vessels.vesselModelCache) {
      const model = Vessels.vesselModelCache.clone();
      this.setupVesselModel(model, vesselGroup, notification, scale);
    } else if (Vessels.vesselModelLoading) {
      Vessels.vesselModelLoading.then(cachedModel => {
        const model = cachedModel.clone();
        this.setupVesselModel(model, vesselGroup, notification, scale);
      });
    } else {
      Vessels.vesselModelLoading = new Promise((resolve, reject) => {
        new GLTFLoader().load(
          '/assets/models/cargo_ship.glb',
          gltf => {
            Vessels.vesselModelCache = gltf.scene;
            Vessels.vesselModelLoading = null;
            const model = gltf.scene.clone();
            this.setupVesselModel(model, vesselGroup, notification, scale);
            resolve(gltf.scene);
          },
          undefined,
          error => {
            console.error(`Error loading vessel model:`, error);
            Vessels.vesselModelLoading = null;
            this.createFallbackVessel(vesselGroup, notification);
            reject(error);
          }
        );
      });
    }

    if (notification.id) {
      this.vessels.set(notification.id, vesselGroup);
      this.vesselNotifications.set(notification.id, notification);

      // Restore state from localStorage or set to default
      const savedState = this.loadVesselState(notification.id);
      if (savedState) {
        vesselGroup.position.set(savedState.position.x, savedState.position.y, savedState.position.z);
        vesselGroup.rotation.set(savedState.rotation.x, savedState.rotation.y, savedState.rotation.z, savedState.rotation.order as THREE.EulerOrder);
        this.vesselAnimationState.set(notification.id, savedState.animationState);
      } else {
        vesselGroup.position.copy(this.SPAWN_POINT);
        this.vesselAnimationState.set(notification.id, VesselAnimationState.AT_SPAWN);
      }
    }

    this.object.add(vesselGroup);
    return vesselGroup;
  }

  private setupVesselModel(model: THREE.Group, vesselGroup: THREE.Group, notification: NotificationDto, scale: number): void {
    model.name = 'VesselModel';
    const box = new THREE.Box3().setFromObject(model);
    const modelSize = new THREE.Vector3();
    box.getSize(modelSize);
    const center = new THREE.Vector3();
    box.getCenter(center);

    const targetLength = 220;
    const currentLength = Math.max(modelSize.x, modelSize.y, modelSize.z);
    const baseScale = targetLength / currentLength;
    const finalScale = baseScale * scale;
    model.scale.set(finalScale, finalScale, finalScale);
    model.position.set(-center.x * finalScale, -center.y * finalScale, -center.z * finalScale);

    model.traverse(child => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    vesselGroup.add(model);

    const scaledBox = new THREE.Box3().setFromObject(model);
    const height = scaledBox.getSize(new THREE.Vector3()).y;
    const labelText = notification.vesselIMO || notification.id || 'Unknown';
    this.createTextLabel(labelText, vesselGroup, height + 5);
    
    // Create status indicator
    if (notification.id) {
      this.createStatusIndicator(vesselGroup, notification.id, height + 15);
    }
  }

  private createFallbackVessel(vesselGroup: THREE.Group, notification: NotificationDto): void {
    const cargoVolume = notification.cargoVolume || 1000;
    const length = Math.min(200, Math.max(50, cargoVolume / 10));
    const width = length / 6;
    const height = width * 0.8;

    const geometry = new THREE.BoxGeometry(length, height, width);
    const material = new THREE.MeshStandardMaterial({ color: 0x2C3E50 });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'FallbackVessel';
    mesh.position.y = height / 2;
    vesselGroup.add(mesh);

    const labelText = notification.vesselIMO || notification.id || 'Unknown';
    this.createTextLabel(labelText, vesselGroup, height + 10);
    
    // Create status indicator for fallback vessel
    if (notification.id) {
      this.createStatusIndicator(vesselGroup, notification.id, height + 20);
    }
  }

  private getTargetPosition(notification: NotificationDto): THREE.Vector3 {
    if (notification.assignedDock) {
      const dockLayout = this.dockLayouts.get(notification.assignedDock);
      if (dockLayout) {
        const targetPosition = new THREE.Vector3();
        if (dockLayout.berthPosition) {
          targetPosition.set(dockLayout.berthPosition.x, dockLayout.berthPosition.y + 7, dockLayout.berthPosition.z);
        } else {
          targetPosition.copy(dockLayout.position);
        }
        return targetPosition;
      }
    }
    return this.defaultAnchoragePosition.clone();
  }

  update(delta: number): void {
    const now = new Date();
    this.vessels.forEach((vesselGroup, id) => {
      const notification = this.vesselNotifications.get(id);
      let state = this.vesselAnimationState.get(id);

      if (!notification || state === VesselAnimationState.GONE) return;

      const arrivalTime = notification.expectedArrival ? new Date(notification.expectedArrival) : null;
      const departureTime = notification.expectedDeparture ? new Date(notification.expectedDeparture) : null;

      if (arrivalTime && now >= arrivalTime && state === VesselAnimationState.AT_SPAWN) {
        state = VesselAnimationState.ARRIVING;
        this.vesselAnimationState.set(id, state);
        this.updateVesselStatus(id, VesselOperationalStatus.ARRIVING);
      }
      if (departureTime && now >= departureTime && state === VesselAnimationState.DOCKED) {
        state = VesselAnimationState.DEPARTING;
        this.vesselAnimationState.set(id, state);
        this.updateVesselStatus(id, VesselOperationalStatus.DEPARTING);
      }

      const targetPosition = this.getTargetPosition(notification);

      switch (state) {
        case VesselAnimationState.ARRIVING:
          vesselGroup.lookAt(targetPosition);
          vesselGroup.rotateY(Math.PI / 2);
          if (vesselGroup.position.distanceTo(targetPosition) < 1) {
            vesselGroup.position.copy(targetPosition);
            if (notification.assignedDock) {
              const dockLayout = this.dockLayouts.get(notification.assignedDock);
              if (dockLayout) {
                vesselGroup.rotation.y = dockLayout.rotation.y - Math.PI / 2;
              }
            }
            this.vesselAnimationState.set(id, VesselAnimationState.DOCKED);
            this.updateVesselStatus(id, VesselOperationalStatus.DOCKED);
          } else {
            const direction = new THREE.Vector3().subVectors(targetPosition, vesselGroup.position).normalize();
            vesselGroup.position.add(direction.multiplyScalar(this.ANIMATION_SPEED * delta));
          }
          break;
        case VesselAnimationState.DEPARTING:
          vesselGroup.lookAt(this.DEPART_POINT);
          vesselGroup.rotateY(Math.PI / 2);
          if (vesselGroup.position.distanceTo(this.DEPART_POINT) < 1) {
            this.vesselAnimationState.set(id, VesselAnimationState.GONE);
            vesselGroup.visible = false;
          } else {
            const direction = new THREE.Vector3().subVectors(this.DEPART_POINT, vesselGroup.position).normalize();
            vesselGroup.position.add(direction.multiplyScalar(this.ANIMATION_SPEED * delta));
          }
          break;
        case VesselAnimationState.DOCKED:
          // Update operational status based on time in dock
          if (arrivalTime && departureTime) {
            const totalStay = departureTime.getTime() - arrivalTime.getTime();
            const elapsed = now.getTime() - arrivalTime.getTime();
            const progress = elapsed / totalStay;

            if (progress < 0.1) {
              this.updateVesselStatus(id, VesselOperationalStatus.DOCKED);
            } else if (progress < 0.5) {
              this.updateVesselStatus(id, VesselOperationalStatus.UNLOADING);
            } else if (progress < 0.9) {
              this.updateVesselStatus(id, VesselOperationalStatus.LOADING);
            } else {
              this.updateVesselStatus(id, VesselOperationalStatus.DOCKED);
            }
          }
          break;
      }
    });

    // Update status indicator animations
    this.updateStatusIndicators(delta);
  }

  public getOccupiedDocks(): Set<string> {
    const occupiedDocks = new Set<string>();
    this.vesselAnimationState.forEach((state, notificationId) => {
      if (state === VesselAnimationState.DOCKED) {
        const notification = this.vesselNotifications.get(notificationId);
        if (notification && notification.assignedDock) {
          occupiedDocks.add(notification.assignedDock);
        }
      }
    });
    return occupiedDocks;
  }

  private saveVesselStates(): void {
    const states: { [key: string]: SavedVesselState } = {};
    this.vessels.forEach((vessel, id) => {
      const animationState = this.vesselAnimationState.get(id);
      if (animationState !== undefined) {
        states[id] = {
          position: { x: vessel.position.x, y: vessel.position.y, z: vessel.position.z },
          rotation: { x: vessel.rotation.x, y: vessel.rotation.y, z: vessel.rotation.z, order: vessel.rotation.order },
          animationState: animationState
        };
      }
    });
    localStorage.setItem('vesselStates', JSON.stringify(states));
  }

  private loadVesselState(id: string): SavedVesselState | null {
    const savedStates = this.getAllSavedStates();
    return savedStates ? savedStates[id] : null;
  }

  private getAllSavedStates(): { [key: string]: SavedVesselState } | null {
    const savedStates = localStorage.getItem('vesselStates');
    return savedStates ? JSON.parse(savedStates) : null;
  }

  private createTextLabel(text: string, parent: THREE.Group, height: number): void {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return;
    canvas.width = 512;
    canvas.height = 128;
    context.fillStyle = 'rgba(0, 0, 0, 0.7)';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.font = 'bold 56px Arial';
    context.fillStyle = '#FFFFFF';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, canvas.width / 2, canvas.height / 2);
    const texture = new THREE.CanvasTexture(canvas);
    const spriteMaterial = new THREE.SpriteMaterial({ map: texture, transparent: true });
    const sprite = new THREE.Sprite(spriteMaterial);
    sprite.scale.set(25, 6.25, 1);
    sprite.position.set(0, height, 0);
    sprite.name = 'Label';
    parent.add(sprite);
  }

  /**
   * Create a visual status indicator for a vessel
   */
  private createStatusIndicator(parent: THREE.Group, notificationId: string, height: number): void {
    // Create a glowing sphere as status indicator
    const geometry = new THREE.SphereGeometry(3, 16, 16);
    const material = new THREE.MeshStandardMaterial({
      color: 0xffa500, // Default orange (waiting)
      emissive: 0xffa500,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.9
    });
    
    const indicator = new THREE.Mesh(geometry, material);
    indicator.position.set(0, height + 10, 0);
    indicator.name = 'StatusIndicator';
    
    // Add pulsing animation data
    indicator.userData['pulsePhase'] = Math.random() * Math.PI * 2;
    
    parent.add(indicator);
    this.statusIndicators.set(notificationId, indicator);

    // Initialize with WAITING status
    this.vesselOperationalStatus.set(notificationId, VesselOperationalStatus.WAITING);
  }

  /**
   * Update vessel operational status and visual indicator
   */
  public updateVesselStatus(notificationId: string, status: VesselOperationalStatus): void {
    const indicator = this.statusIndicators.get(notificationId);
    if (!indicator || !indicator.material) return;

    const config = VESSEL_STATUS_CONFIGS[status];
    const material = indicator.material as THREE.MeshStandardMaterial;
    
    material.color.setHex(config.color);
    material.emissive.setHex(config.color);
    
    this.vesselOperationalStatus.set(notificationId, status);
  }

  /**
   * Get current operational status of a vessel
   */
  public getVesselStatus(notificationId: string): VesselOperationalStatus | undefined {
    return this.vesselOperationalStatus.get(notificationId);
  }

  /**
   * Update status indicators with pulsing animation
   */
  private updateStatusIndicators(delta: number): void {
    this.statusIndicators.forEach((indicator, notificationId) => {
      if (!indicator.material) return;
      
      const material = indicator.material as THREE.MeshStandardMaterial;
      const phase = indicator.userData['pulsePhase'] || 0;
      
      // Pulsing effect
      const pulse = Math.sin(phase + Date.now() * 0.003) * 0.3 + 0.7;
      material.emissiveIntensity = pulse;
      
      // Gentle rotation
      indicator.rotation.y += delta * 0.5;
    });
  }

  dispose(): void {
    window.removeEventListener('beforeunload', () => this.saveVesselStates());
    this.vessels.forEach(vessel => this.disposeGroup(vessel));
    this.vessels.clear();
    this.vesselNotifications.clear();
    this.vesselAnimationState.clear();
    this.vesselOperationalStatus.clear();
    this.statusIndicators.clear();
    this.object.clear();
  }

  private disposeGroup(group: THREE.Group): void {
    group.traverse(object => {
      if (object instanceof THREE.Mesh) {
        object.geometry?.dispose();
        if (Array.isArray(object.material)) {
          object.material.forEach(material => material.dispose());
        } else {
          object.material?.dispose();
        }
      }
    });
    group.clear();
  }
}
