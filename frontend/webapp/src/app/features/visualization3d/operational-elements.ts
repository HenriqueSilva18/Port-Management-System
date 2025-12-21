/**
 * Operational Elements Manager
 * Manages vessels and resources (cranes) in the 3D scene
 */

import * as THREE from 'three';
import { VesselVisitDto, DockLayoutDto } from './models';
import { PhysicalResourceDto } from '../../api/models/physical-resource-dto';

export class OperationalElements {
  public object: THREE.Group;
  public vessels: Map<string, THREE.Group>;
  public resources: Map<string, THREE.Group>;

  constructor(
    vesselData: VesselVisitDto[],
    resourceData: PhysicalResourceDto[],
    dockLayouts: Map<string, DockLayoutDto>,
    storageAreaLayouts: Map<string, any>
  ) {
    console.log('\n=== Initializing Operational Elements ===');
    console.log(`Input: ${vesselData.length} vessels, ${resourceData.length} resources`);

    // Log vessel details for debugging
    if (vesselData.length > 0) {
      console.log('[VESSEL] Vessel data received:');
      vesselData.forEach((v, index) => {
        console.log(`  ${index + 1}. ${v.vesselName || v.notificationId} (IMO: ${v.vesselIMO}) → Dock: ${v.assignedDock || 'NONE'}`);
      });
    }

    // Initialize the main group to hold all operational elements
    this.object = new THREE.Group();
    this.object.name = 'OperationalElements';

    // Initialize maps for storing vessels and resources
    this.vessels = new Map<string, THREE.Group>();
    this.resources = new Map<string, THREE.Group>();

    // Count cranes per dock for distribution
    const cranesPerDock = new Map<string, number>();
    resourceData.forEach((resource) => {
      if (resource.assignedArea) {
        cranesPerDock.set(resource.assignedArea, (cranesPerDock.get(resource.assignedArea) || 0) + 1);
      }
    });

    console.log('[CRANE] Cranes per dock/area:', Array.from(cranesPerDock.entries()));

    // Track crane index per dock for positioning
    const craneIndexPerDock = new Map<string, number>();

    // Create vessels from vesselData
    let vesselsCreated = 0;
    let vesselsSkipped = 0;

    vesselData.forEach((vessel) => {
      // Validate vessel has required data
      if (!vessel.notificationId) {
        console.warn('[VESSEL] Skipping vessel without notification ID:', vessel);
        vesselsSkipped++;
        return;
      }

      // Check for missing dock assignment
      if (!vessel.assignedDock) {
        console.warn(`[VESSEL] Skipping vessel ${vessel.vesselName || vessel.notificationId} - missing dock assignment`);
        vesselsSkipped++;
        return;
      }

      // Check for invalid dock reference
      const dockLayout = dockLayouts.get(vessel.assignedDock);
      if (!dockLayout) {
        console.error(`[VESSEL] Skipping vessel ${vessel.vesselName || vessel.notificationId} - invalid dock reference: ${vessel.assignedDock}`);
        vesselsSkipped++;
        return;
      }

      try {
        console.log(`[VESSEL] Creating vessel: ${vessel.vesselName || vessel.notificationId} at dock ${vessel.assignedDock}`);
        const vesselGroup = this.createVessel(vessel, dockLayout);
        if (vesselGroup) {
          this.vessels.set(vessel.notificationId, vesselGroup);
          this.object.add(vesselGroup);
          vesselsCreated++;
          console.log(`[VESSEL] ✓ Successfully added vessel ${vessel.vesselName || vessel.notificationId} to scene at position (${vesselGroup.position.x.toFixed(1)}, ${vesselGroup.position.y.toFixed(1)}, ${vesselGroup.position.z.toFixed(1)})`);
        } else {
          console.warn(`[VESSEL] ✗ createVessel returned null for ${vessel.vesselName || vessel.notificationId}`);
          vesselsSkipped++;
        }
      } catch (error) {
        console.error(`[VESSEL] Failed to create vessel ${vessel.vesselName || vessel.notificationId}:`, error);
        vesselsSkipped++;
      }
    });

    console.log(`[VESSEL] Summary: ${vesselsCreated} created, ${vesselsSkipped} skipped`);

    // Create cranes from resourceData
    let cranesCreated = 0;
    let cranesSkipped = 0;

    resourceData.forEach((resource) => {
      // Validate resource has required data
      if (!resource.code) {
        console.warn('[CRANE] Skipping resource without code:', resource);
        cranesSkipped++;
        return;
      }

      // Check for missing assigned area (already filtered by service, but double-check)
      if (!resource.assignedArea) {
        console.warn(`[CRANE] Skipping resource ${resource.code} without assigned area`);
        cranesSkipped++;
        return;
      }

      try {
        // Get crane index for this dock
        const dockId = resource.assignedArea;
        const craneIndex = craneIndexPerDock.get(dockId) || 0;
        const totalCranes = cranesPerDock.get(dockId) || 1;

        console.log(`[CRANE] Creating crane: ${resource.code} at ${resource.assignedArea} (crane ${craneIndex + 1}/${totalCranes})`);

        craneIndexPerDock.set(dockId, craneIndex + 1);

        const crane = this.createCrane(resource, dockLayouts, storageAreaLayouts, craneIndex, totalCranes);
        if (crane) {
          this.resources.set(resource.code, crane);
          this.object.add(crane);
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
    console.log(`=== Operational Elements Initialized: ${vesselsCreated} vessels, ${cranesCreated} cranes ===\n`);
  }

  /**
   * Create a vessel 3D model
   * @param vessel The vessel visit data
   * @param dockLayout The dock layout for positioning
   * @returns The vessel group or null if creation failed
   */
  private createVessel(
    vessel: VesselVisitDto,
    dockLayout: DockLayoutDto
  ): THREE.Group | null {
    const vesselGroup = new THREE.Group();
    vesselGroup.name = `vessel_${vessel.notificationId}`;

    // Determine vessel dimensions based on type (reduced by ~25%)
    const vesselType = vessel.vesselTypeName?.toLowerCase() || '';
    let length = 120; // Default length (was 150)
    let width = 20;   // Default width (was 25)
    let height = 8;   // Default height (was 10)
    let vesselColor = 0x4488ff; // Default blue

    if (vesselType.includes('container')) {
      // Container Ship: Large vessel
      length = 160;  // was 200
      width = 24;    // was 30
      height = 12;   // was 15
      vesselColor = 0x3366cc; // Dark blue
    } else if (vesselType.includes('bulk')) {
      // Bulk Carrier: Medium-large vessel
      length = 140;  // was 180
      width = 22;    // was 28
      height = 10;   // was 12
      vesselColor = 0x996633; // Brown
    } else if (vesselType.includes('tanker')) {
      // Tanker: Large vessel
      length = 170;  // was 220
      width = 25;    // was 32
      height = 11;   // was 14
      vesselColor = 0x666666; // Gray
    }

    // Create vessel components
    // Create vessel components (Hull)
    const hullGeometry = new THREE.BoxGeometry(length, height, width);

    // Load textures using TextureLoader
    const textureLoader = new THREE.TextureLoader();
    const hullTex = textureLoader.load('assets/texture/vessel/hull.png');
    const deckTex = textureLoader.load('assets/texture/vessel/deck.png');

    // Configure texture wrapping and tiling
    hullTex.wrapS = hullTex.wrapT = THREE.RepeatWrapping;
    hullTex.repeat.set(length / 20, height / 10);

    deckTex.wrapS = deckTex.wrapT = THREE.RepeatWrapping;
    deckTex.repeat.set(length / 40, width / 20);

    const hullMat = new THREE.MeshStandardMaterial({
      map: hullTex,
      color: 0x883333, // Rusted iron base color
      roughness: 0.6,
      metalness: 0.4
    });

    const deckMat = new THREE.MeshStandardMaterial({
      map: deckTex,
      color: 0x777777, // Industrial grey base color
      roughness: 0.7,
      metalness: 0.2
    });

    const bottomMat = new THREE.MeshStandardMaterial({ color: 0x111111 });

    // 0:Right, 1:Left, 2:Top, 3:Bottom, 4:Front, 5:Back
    // For BoxGeometry(length, height, width): px(+x), nx(-x), py(+y), ny(-y), pz(+z), nz(-z)
    const materials = [
      hullMat, // px
      hullMat, // nx
      deckMat, // py (top)
      bottomMat, // ny (bottom)
      hullMat, // pz
      hullMat  // nz
    ];

    const hull = new THREE.Mesh(hullGeometry, materials);
    hull.position.y = height / 2; // Position hull above water
    hull.castShadow = true;
    hull.receiveShadow = true;
    vesselGroup.add(hull);

    // 2. Superstructure (bridge/cabin area)
    const superWidth = width * 0.8;
    const superHeight = height * 1.2;
    const superLength = length * 0.15;
    const superGeometry = new THREE.BoxGeometry(superLength, superHeight, superWidth);
    const superMaterial = new THREE.MeshStandardMaterial({
      color: 0xeeeeee, // Light gray/white
      roughness: 0.6,
      metalness: 0.2
    });
    const superstructure = new THREE.Mesh(superGeometry, superMaterial);
    superstructure.position.y = height + superHeight / 2;
    superstructure.position.x = -length * 0.3; // Position towards stern
    superstructure.castShadow = true;
    superstructure.receiveShadow = true;
    vesselGroup.add(superstructure);

    // 3. Funnel (smokestack)
    const funnelRadius = width * 0.1;
    const funnelHeight = height * 0.8;
    const funnelGeometry = new THREE.CylinderGeometry(funnelRadius, funnelRadius, funnelHeight, 8);
    const funnelMaterial = new THREE.MeshStandardMaterial({
      color: 0xff6600, // Orange
      roughness: 0.5,
      metalness: 0.4
    });
    const funnel = new THREE.Mesh(funnelGeometry, funnelMaterial);
    funnel.position.y = height + superHeight + funnelHeight / 2;
    funnel.position.x = -length * 0.3;
    funnel.castShadow = true;
    funnel.receiveShadow = true;
    vesselGroup.add(funnel);

    // 4. Add Status Indicator (US 4.2.4)
    const indicatorGeometry = new THREE.SphereGeometry(Math.min(width, length) * 0.15, 16, 16);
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

    // 5. Add vessel name label
    const label = this.createTextLabel(
      vessel.vesselName || 'VESSEL',
      64,
      'white',
      vesselColor
    );
    label.position.y = height + superHeight + funnelHeight + 3;
    vesselGroup.add(label);

    // Position vessel at dock's berth position with offset to be visible
    try {
      // Calculate offset based on dock rotation to move vessel away from dock
      const offsetDistance = 30; // Distance from dock (reduced from 50)
      const rotationY = dockLayout.rotation.y;

      // Calculate offset in world space based on dock rotation
      const offsetX = Math.sin(rotationY) * offsetDistance;
      const offsetZ = Math.cos(rotationY) * offsetDistance;

      vesselGroup.position.set(
        dockLayout.berthPosition.x + offsetX,
        dockLayout.berthPosition.y,
        dockLayout.berthPosition.z + offsetZ
      );

      // Apply dock rotation to align vessel
      vesselGroup.rotation.set(
        dockLayout.rotation.x,
        dockLayout.rotation.y,
        dockLayout.rotation.z
      );

      console.log(`[VESSEL] Positioned ${vessel.vesselName || vessel.notificationId} at (${vesselGroup.position.x}, ${vesselGroup.position.y}, ${vesselGroup.position.z}) with offset from dock`);
    } catch (error) {
      console.error(`[VESSEL] Failed to position vessel ${vessel.vesselName || vessel.notificationId}:`, error);
      return null;
    }

    return vesselGroup;
  }

  /**
   * Create a crane 3D model
   * @param resource The physical resource data
   * @param dockLayouts Map of dock layouts for positioning
   * @param storageAreaLayouts Map of storage area layouts for positioning
   * @param craneIndex Index of this crane at the dock (0-based)
   * @param totalCranes Total number of cranes at this dock
   * @returns The crane group or null if creation failed
   */
  private createCrane(
    resource: PhysicalResourceDto,
    dockLayouts: Map<string, DockLayoutDto>,
    storageAreaLayouts: Map<string, any>,
    craneIndex: number = 0,
    totalCranes: number = 1
  ): THREE.Group | null {
    const craneGroup = new THREE.Group();
    craneGroup.name = resource.code || 'Unknown Crane';

    // Determine crane type and dimensions
    const craneType = resource.type?.toLowerCase() || '';
    let towerHeight = 20; // Default medium tower
    let boomLength = 30; // Default medium boom
    let craneColor = 0xffaa00; // Default orange

    if (craneType.includes('ship-to-shore') || craneType.includes('sts')) {
      // Ship-to-shore crane: tall tower, long boom
      towerHeight = 40;
      boomLength = 60;
      craneColor = 0xff6600; // Bright orange
    } else if (craneType.includes('yard') || craneType.includes('gantry') || craneType.includes('rtg')) {
      // Yard gantry crane: medium tower, medium boom
      towerHeight = 20;
      boomLength = 30;
      craneColor = 0xffcc00; // Yellow-orange
    }

    // Create crane components
    const baseSize = 8;
    const towerRadius = 1.5;
    const boomHeight = 2;
    const boomWidth = 1.5;
    const trolleySize = 2;

    // 1. Base (platform/foundation)
    const baseGeometry = new THREE.BoxGeometry(baseSize, 2, baseSize);
    const baseMaterial = new THREE.MeshStandardMaterial({
      color: 0x555555,
      roughness: 0.7,
      metalness: 0.3
    });
    const base = new THREE.Mesh(baseGeometry, baseMaterial);
    base.position.y = 1; // Half of base height
    base.castShadow = true;
    base.receiveShadow = true;
    craneGroup.add(base);

    // 2. Tower (vertical support)
    const towerGeometry = new THREE.CylinderGeometry(towerRadius, towerRadius, towerHeight, 8);
    const towerMaterial = new THREE.MeshStandardMaterial({
      color: craneColor,
      roughness: 0.6,
      metalness: 0.4
    });
    const tower = new THREE.Mesh(towerGeometry, towerMaterial);
    tower.position.y = 2 + towerHeight / 2; // Base height + half tower height
    tower.castShadow = true;
    tower.receiveShadow = true;
    craneGroup.add(tower);

    // 3. Boom (horizontal arm)
    const boomGeometry = new THREE.BoxGeometry(boomLength, boomHeight, boomWidth);
    const boomMaterial = new THREE.MeshStandardMaterial({
      color: craneColor,
      roughness: 0.6,
      metalness: 0.4
    });
    const boom = new THREE.Mesh(boomGeometry, boomMaterial);
    boom.position.y = 2 + towerHeight; // Top of tower
    boom.position.x = boomLength / 2 - towerRadius; // Extend from tower
    boom.castShadow = true;
    boom.receiveShadow = true;
    craneGroup.add(boom);

    // 4. Trolley (moving component on boom)
    const trolleyGeometry = new THREE.BoxGeometry(trolleySize, trolleySize * 1.5, trolleySize);
    const trolleyMaterial = new THREE.MeshStandardMaterial({
      color: 0x333333,
      roughness: 0.5,
      metalness: 0.6
    });
    const trolley = new THREE.Mesh(trolleyGeometry, trolleyMaterial);
    trolley.position.y = 2 + towerHeight - boomHeight / 2 - trolleySize * 0.75; // Hang below boom
    trolley.position.x = boomLength / 4; // Position along boom
    trolley.castShadow = true;
    trolley.receiveShadow = true;
    craneGroup.add(trolley);

    // 5. Add crane code label
    const label = this.createTextLabel(resource.code || 'CRANE', 64, 'white', craneColor);
    label.position.y = 2 + towerHeight + 3; // Above the boom
    craneGroup.add(label);

    // Parse assigned area and position crane
    const assignedArea = resource.assignedArea || '';
    let positioned = false;

    // Try to match with dock
    const dockLayout = dockLayouts.get(assignedArea);
    if (dockLayout) {
      try {
        // Calculate spacing for multiple cranes along the dock
        // Use dock length from database if available, otherwise use scale
        const dockLength = dockLayout.length || (dockLayout.scale.x * 100) || 100;
        const spacing = dockLength / (totalCranes + 1); // Divide dock into sections
        const offset = spacing * (craneIndex + 1) - dockLength / 2; // Position along dock

        console.log(`[CRANE] Dock ${assignedArea} length: ${dockLength}, spacing: ${spacing}, offset for crane ${craneIndex + 1}: ${offset}`);

        // Calculate position based on dock rotation
        const rotationY = dockLayout.rotation.y;
        const offsetX = Math.cos(rotationY) * offset;
        const offsetZ = -Math.sin(rotationY) * offset;

        // Position crane along the dock
        craneGroup.position.set(
          dockLayout.berthPosition.x + offsetX,
          dockLayout.berthPosition.y,
          dockLayout.berthPosition.z + offsetZ
        );

        // Apply dock rotation to align crane
        craneGroup.rotation.set(
          dockLayout.rotation.x,
          dockLayout.rotation.y,
          dockLayout.rotation.z
        );

        positioned = true;
        console.log(`[CRANE] Positioned crane ${resource.code} (${craneIndex + 1}/${totalCranes}) at dock ${assignedArea} (${craneGroup.position.x.toFixed(1)}, ${craneGroup.position.y.toFixed(1)}, ${craneGroup.position.z.toFixed(1)})`);
      } catch (error) {
        console.error(`[CRANE] Failed to position crane ${resource.code} at dock ${assignedArea}:`, error);
        return null;
      }
    }

    // Try to match with storage area (yard)
    if (!positioned) {
      const storageLayout = storageAreaLayouts.get(assignedArea);
      if (storageLayout) {
        try {
          // Position at storage area center
          craneGroup.position.set(
            storageLayout.position.x,
            storageLayout.position.y,
            storageLayout.position.z
          );
          positioned = true;
          console.log(`[CRANE] Positioned crane ${resource.code} at yard ${assignedArea} (${storageLayout.position.x}, ${storageLayout.position.y}, ${storageLayout.position.z})`);
        } catch (error) {
          console.error(`[CRANE] Failed to position crane ${resource.code} at yard ${assignedArea}:`, error);
          return null;
        }
      }
    }

    // If still not positioned, log error and skip
    if (!positioned) {
      console.error(`[CRANE] Invalid area reference - could not find location for crane ${resource.code} with assigned area: ${assignedArea}`);
      console.error(`[CRANE] Available docks: ${Array.from(dockLayouts.keys()).join(', ')}`);
      console.error(`[CRANE] Available yards: ${Array.from(storageAreaLayouts.keys()).join(', ')}`);
      return null;
    }

    return craneGroup;
  }

  /**
   * Create a text label using canvas texture
   * @param text The text to display
   * @param size The font size
   * @param textColor The text color
   * @param backgroundColor The background color
   * @returns A sprite with the text label
   */
  private createTextLabel(
    text: string,
    size: number,
    textColor: string,
    backgroundColor: number
  ): THREE.Sprite {
    // Create canvas for text rendering
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    canvas.width = 512;
    canvas.height = 128;

    // Draw background
    context.fillStyle = `#${backgroundColor.toString(16).padStart(6, '0')}`;
    context.fillRect(0, 0, canvas.width, canvas.height);

    // Draw text
    context.font = `bold ${size}px Arial`;
    context.fillStyle = textColor;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, canvas.width / 2, canvas.height / 2);

    // Create texture from canvas
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;

    // Create sprite material
    const spriteMaterial = new THREE.SpriteMaterial({
      map: texture,
      transparent: false
    });

    // Create sprite
    const sprite = new THREE.Sprite(spriteMaterial);
    sprite.scale.set(20, 5, 1); // Scale to appropriate size

    return sprite;
  }

  /**
   * Get a vessel by its notification ID
   * @param vesselId The notification ID of the vessel
   * @returns The vessel group or undefined if not found
   */
  getVessel(vesselId: string): THREE.Group | undefined {
    return this.vessels.get(vesselId);
  }

  /**
   * Get a resource by its code
   * @param resourceCode The code of the resource
   * @returns The resource group or undefined if not found
   */
  getResource(resourceCode: string): THREE.Group | undefined {
    return this.resources.get(resourceCode);
  }

  /**
   * Get all vessels
   * @returns Map of all vessels
   */
  getVessels(): Map<string, THREE.Group> {
    return this.vessels;
  }

  /**
   * Get all resources
   * @returns Map of all resources
   */
  getResources(): Map<string, THREE.Group> {
    return this.resources;
  }

  /**
   * Dispose of all operational elements and clean up resources
   */
  dispose(): void {
    // Dispose all vessels
    this.vessels.forEach((vessel) => {
      vessel.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((material) => material.dispose());
          } else {
            child.material.dispose();
          }
        } else if (child instanceof THREE.Sprite) {
          // Dispose sprite materials and textures (used for labels)
          const spriteMaterial = child.material as THREE.SpriteMaterial;
          if (spriteMaterial.map) {
            spriteMaterial.map.dispose();
          }
          spriteMaterial.dispose();
        }
      });
      this.object.remove(vessel);
    });
    this.vessels.clear();

    // Dispose all resources
    this.resources.forEach((resource) => {
      resource.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach((material) => material.dispose());
          } else {
            child.material.dispose();
          }
        } else if (child instanceof THREE.Sprite) {
          // Dispose sprite materials and textures (used for labels)
          const spriteMaterial = child.material as THREE.SpriteMaterial;
          if (spriteMaterial.map) {
            spriteMaterial.map.dispose();
          }
          spriteMaterial.dispose();
        }
      });
      this.object.remove(resource);
    });
    this.resources.clear();

    // Clear the main group
    this.object.clear();
  }
}
