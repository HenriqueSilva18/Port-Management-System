import * as THREE from 'three';
import { NotificationDto } from '../../api/models/notification-dto';
import { DockLayoutDto } from './models/port-layout.interface';
import { VesselOperationalStatus, VESSEL_STATUS_CONFIGS } from './models/vessel-status.enum';

/**
 * Animation states for vessels
 */
export enum VesselAnimationState {
  AT_SPAWN,
  ARRIVING,
  AT_DOCK,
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

  // Texture loading for ship aesthetics
  private static hullTexture: THREE.Texture | null = null;
  private static deckTexture: THREE.Texture | null = null;
  private static texturesLoaded = false;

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

    // Pre-load textures if not already loaded
    this.loadTextures();

    // Add event listener to save state before the page is unloaded
    window.addEventListener('beforeunload', () => this.saveVesselStates());
  }

  private loadTextures(): void {
    if (Vessels.texturesLoaded) return;

    const loader = new THREE.TextureLoader();
    Vessels.hullTexture = loader.load('assets/texture/vessel/hull.png');
    Vessels.deckTexture = loader.load('assets/texture/vessel/deck.png');

    if (Vessels.hullTexture) {
      Vessels.hullTexture.wrapS = THREE.RepeatWrapping;
      Vessels.hullTexture.wrapT = THREE.RepeatWrapping;
    }
    if (Vessels.deckTexture) {
      Vessels.deckTexture.wrapS = THREE.RepeatWrapping;
      Vessels.deckTexture.wrapT = THREE.RepeatWrapping;
    }

    Vessels.texturesLoaded = true;
  }

  createVesselsFromNotifications(notifications: NotificationDto[]): number {
    const now = new Date();
    const savedStates = this.getAllSavedStates();

    const activeNotifications = notifications.filter(notification => {
      if (!notification.id) return false;

      if (savedStates && savedStates[notification.id]) {
        return true;
      }

      if (!notification.expectedDeparture) return true;
      const departureTime = new Date(notification.expectedDeparture);
      return departureTime > now;
    });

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

    // Dimensions based on cargo volume
    const cargoVolume = notification.cargoVolume || 1000;
    const length = Math.min(200, Math.max(80, cargoVolume / 8));
    const width = length / 5;
    const height = width * 0.6;

    // Create textured box mesh
    const geometry = new THREE.BoxGeometry(length, height, width);

    // Material array: 0:Right, 1:Left, 2:Top, 3:Bottom, 4:Front, 5:Back
    // Standard Three.js Box order: px, nx, py, ny, pz, nz
    // Our ship orientation: Long side is X, Height is Y, Width is Z
    // Front/Back are sides, Right/Left are ends?
    // Actually: px/nx are sides (Length), py/ny are Top/Bottom, pz/nz are ends (Width)

    // We want the hull on sides and ends, and deck on top.
    const hullMat = new THREE.MeshStandardMaterial({
      map: (Vessels.hullTexture ? Vessels.hullTexture.clone() : null),
      color: 0x883333, // Rusted iron base color
      roughness: 0.6,
      metalness: 0.4
    });
    const deckMat = new THREE.MeshStandardMaterial({
      map: (Vessels.deckTexture ? Vessels.deckTexture.clone() : null),
      color: 0x777777, // Industrial grey base color
      roughness: 0.7,
      metalness: 0.2
    });
    const bottomMat = new THREE.MeshStandardMaterial({ color: 0x111111 });

    // Adjust tiling for side textures
    if (hullMat.map) {
      hullMat.map.wrapS = THREE.RepeatWrapping;
      hullMat.map.wrapT = THREE.RepeatWrapping;
      hullMat.map.repeat.set(length / 20, height / 10);
      hullMat.map.needsUpdate = true;
    }
    if (deckMat.map) {
      deckMat.map.wrapS = THREE.RepeatWrapping;
      deckMat.map.wrapT = THREE.RepeatWrapping;
      deckMat.map.repeat.set(length / 40, width / 20);
      deckMat.map.needsUpdate = true;
    }

    const materials = [
      hullMat, // px
      hullMat, // nx
      deckMat, // py (top)
      bottomMat, // ny (bottom)
      hullMat, // pz
      hullMat  // nz
    ];

    const mesh = new THREE.Mesh(geometry, materials);
    mesh.position.y = height / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    vesselGroup.add(mesh);

    // Add labels and indicators
    const labelText = notification.vesselIMO || notification.id || 'Unknown';
    this.createTextLabel(labelText, vesselGroup, height + 5);

    if (notification.id) {
      this.createStatusIndicator(vesselGroup, notification.id, height + 15);

      this.vessels.set(notification.id, vesselGroup);
      this.vesselNotifications.set(notification.id, notification);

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
      if (departureTime && now >= departureTime && state === VesselAnimationState.AT_DOCK) {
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
            this.vesselAnimationState.set(id, VesselAnimationState.AT_DOCK);
            this.updateVesselStatus(id, VesselOperationalStatus.WAITING);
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
        case VesselAnimationState.AT_DOCK:
          if (arrivalTime && departureTime) {
            const totalStay = departureTime.getTime() - arrivalTime.getTime();
            const elapsed = now.getTime() - arrivalTime.getTime();
            const progress = elapsed / totalStay;

            // Arriving (polled already) -> Waiting (0-10%) -> Unloading (10-40%) -> Waiting (40-90%) -> Loading (90-100%)
            if (progress < 0.1) {
              this.updateVesselStatus(id, VesselOperationalStatus.WAITING);
            } else if (progress < 0.4) {
              this.updateVesselStatus(id, VesselOperationalStatus.UNLOADING);
            } else if (progress < 0.9) {
              this.updateVesselStatus(id, VesselOperationalStatus.WAITING);
            } else {
              this.updateVesselStatus(id, VesselOperationalStatus.LOADING);
            }
          }
          break;
      }
    });

    this.updateStatusIndicators(delta);
  }

  public getOccupiedDocks(): Set<string> {
    const occupiedDocks = new Set<string>();
    this.vesselAnimationState.forEach((state, notificationId) => {
      if (state === VesselAnimationState.AT_DOCK) {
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

  private createStatusIndicator(parent: THREE.Group, notificationId: string, height: number): void {
    const geometry = new THREE.SphereGeometry(3, 16, 16);
    const material = new THREE.MeshStandardMaterial({
      color: 0xffa500,
      emissive: 0xffa500,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.9
    });

    const indicator = new THREE.Mesh(geometry, material);
    indicator.position.set(0, 40, 0); // Above the ship, high enough to clear labels
    indicator.name = 'StatusIndicator';
    indicator.userData['pulsePhase'] = Math.random() * Math.PI * 2;

    parent.add(indicator);
    this.statusIndicators.set(notificationId, indicator);
    this.vesselOperationalStatus.set(notificationId, VesselOperationalStatus.WAITING);
  }

  public updateVesselStatus(notificationId: string, status: VesselOperationalStatus): void {
    const indicator = this.statusIndicators.get(notificationId);
    if (!indicator || !indicator.material) return;
    const config = VESSEL_STATUS_CONFIGS[status];
    const material = indicator.material as THREE.MeshStandardMaterial;
    material.color.setHex(config.color);
    material.emissive.setHex(config.color);
    this.vesselOperationalStatus.set(notificationId, status);

    // Also update the tooltip status if this vessel is being hovered/selected
    // (This will be handled by the update loop in port-scene.ts)
  }

  public getVesselStatus(notificationId: string): VesselOperationalStatus | undefined {
    return this.vesselOperationalStatus.get(notificationId);
  }

  private updateStatusIndicators(delta: number): void {
    this.statusIndicators.forEach((indicator) => {
      if (!indicator.material) return;
      const material = indicator.material as THREE.MeshStandardMaterial;
      const phase = indicator.userData['pulsePhase'] || 0;
      const pulse = Math.sin(phase + Date.now() * 0.003) * 0.3 + 0.7;
      material.emissiveIntensity = pulse;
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
