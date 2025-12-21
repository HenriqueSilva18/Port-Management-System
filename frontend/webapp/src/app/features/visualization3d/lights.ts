import * as THREE from 'three';

/**
 * Lights class for managing scene illumination
 * Based on Basic_Thumb_Raiser pattern
 * 
 * Parameters:
 * - ambientLight: { color: number, intensity: number }
 * - directionalLight: { color: number, intensity: number, position: { x: number, y: number, z: number } }
 */

interface LightsParameters {
  ambientLight: {
    color: number;
    intensity: number;
  };
  directionalLight: {
    color: number;
    intensity: number;
    position: { x: number; y: number; z: number };
  };
}

export default class Lights {
  object: THREE.Group;
  ambientLight: LightsParameters['ambientLight'];
  directionalLight: LightsParameters['directionalLight'];
  private ambientLightObject!: THREE.AmbientLight;
  private directionalLightObject!: THREE.DirectionalLight;

  constructor(parameters: LightsParameters) {
    // Store parameters
    this.ambientLight = parameters.ambientLight;
    this.directionalLight = parameters.directionalLight;

    // Create a group to hold all lights
    this.object = new THREE.Group();

    // Create ambient light for base illumination (Requirement 5.1)
    this.ambientLightObject = new THREE.AmbientLight(
      this.ambientLight.color,
      this.ambientLight.intensity
    );
    this.object.add(this.ambientLightObject);

    // Create directional light to simulate sunlight (Requirement 5.2)
    this.directionalLightObject = new THREE.DirectionalLight(
      this.directionalLight.color,
      this.directionalLight.intensity
    );

    // Position the directional light
    this.directionalLightObject.position.set(
      this.directionalLight.position.x,
      this.directionalLight.position.y,
      this.directionalLight.position.z
    );

    // Enable shadow casting (Requirement 5.5, 5.6)
    this.directionalLightObject.castShadow = true;

    // Configure shadow properties for directional light
    // These settings ensure good shadow quality while maintaining performance (Requirement 5.5)
    this.directionalLightObject.shadow.mapSize.width = 2048;
    this.directionalLightObject.shadow.mapSize.height = 2048;
    this.directionalLightObject.shadow.camera.near = 0.5;
    this.directionalLightObject.shadow.camera.far = 600;

    // Set shadow camera bounds to cover the port area
    // This ensures shadows are visible across the entire scene
    // Expanded to cover 500x500 port area with margin for vessels and cranes
    this.directionalLightObject.shadow.camera.left = -350;
    this.directionalLightObject.shadow.camera.right = 350;
    this.directionalLightObject.shadow.camera.top = 350;
    this.directionalLightObject.shadow.camera.bottom = -350;

    // Improve shadow quality with bias adjustment
    this.directionalLightObject.shadow.bias = -0.0001;

    // Add directional light to the group
    this.object.add(this.directionalLightObject);

    // Create selection spotlight (US 4.2.5)
    this.selectionSpotlight = new THREE.SpotLight(0xffffff, 0); // Initially off
    // Widen angle for better visibility
    this.selectionSpotlight.angle = Math.PI / 6;
    this.selectionSpotlight.penumbra = 0.5; // Soft edge
    this.selectionSpotlight.decay = 0; // No decay for consistent visibility
    this.selectionSpotlight.distance = 2000;
    this.selectionSpotlight.castShadow = true;

    // Improve spotlight shadow quality
    this.selectionSpotlight.shadow.mapSize.width = 1024;
    this.selectionSpotlight.shadow.mapSize.height = 1024;
    this.selectionSpotlight.shadow.bias = -0.0001;

    this.spotlightTarget = new THREE.Object3D();
    this.selectionSpotlight.target = this.spotlightTarget;

    this.object.add(this.selectionSpotlight);
    this.object.add(this.spotlightTarget);
  }

  private selectionSpotlight: THREE.SpotLight;
  private spotlightTarget: THREE.Object3D;

  /**
   * Updates the selection spotlight position and target (US 4.2.5)
   * @param position New position for the spotlight
   * @param target New target position to illuminate
   * @param active Whether the spotlight should be visible
   */
  updateSelectionSpotlight(position: THREE.Vector3, target: THREE.Vector3, active: boolean): void {
    if (this.selectionSpotlight) {
      this.selectionSpotlight.position.copy(position);
      this.spotlightTarget.position.copy(target);
      // Lowered intensity to 10 (user requested "less bright" again from 20)
      this.selectionSpotlight.intensity = active ? 5.0 : 0;
    }
  }

  /**
   * Updates the intensity of the ambient light
   * @param intensity New intensity value
   */
  updateAmbientIntensity(intensity: number): void {
    if (this.ambientLightObject) {
      this.ambientLightObject.intensity = intensity;
      this.ambientLight.intensity = intensity;
      console.log(`Ambient light intensity updated to ${intensity}`);
    }
  }

  /**
   * Updates the intensity of the directional light
   * @param intensity New intensity value
   */
  updateDirectionalIntensity(intensity: number): void {
    if (this.directionalLightObject) {
      this.directionalLightObject.intensity = intensity;
      this.directionalLight.intensity = intensity;
      console.log(`Directional light intensity updated to ${intensity}`);
    }
  }

  /**
   * Updates the position of the directional light
   * Useful for simulating different times of day
   * @param x X coordinate
   * @param y Y coordinate
   * @param z Z coordinate
   */
  updateDirectionalPosition(x: number, y: number, z: number): void {
    if (this.directionalLightObject) {
      this.directionalLightObject.position.set(x, y, z);
      this.directionalLight.position = { x, y, z };
      console.log(`Directional light position updated to (${x}, ${y}, ${z})`);
    }
  }

  /**
   * Updates shadow camera bounds to ensure shadows cover the entire scene
   * Useful when the scene size changes or shadows are clipped
   * @param left Left bound
   * @param right Right bound
   * @param top Top bound
   * @param bottom Bottom bound
   */
  updateShadowCameraBounds(left: number, right: number, top: number, bottom: number): void {
    if (this.directionalLightObject && this.directionalLightObject.shadow.camera) {
      const shadowCamera = this.directionalLightObject.shadow.camera as THREE.OrthographicCamera;
      shadowCamera.left = left;
      shadowCamera.right = right;
      shadowCamera.top = top;
      shadowCamera.bottom = bottom;
      shadowCamera.updateProjectionMatrix();
      console.log(`Shadow camera bounds updated: left=${left}, right=${right}, top=${top}, bottom=${bottom}`);
    }
  }

  /**
   * Updates shadow camera far plane
   * @param far Far plane distance
   */
  updateShadowCameraFar(far: number): void {
    if (this.directionalLightObject && this.directionalLightObject.shadow.camera) {
      this.directionalLightObject.shadow.camera.far = far;
      this.directionalLightObject.shadow.camera.updateProjectionMatrix();
      console.log(`Shadow camera far plane updated to ${far}`);
    }
  }

  /**
   * Gets the current ambient light intensity
   * @returns Current ambient light intensity
   */
  getAmbientIntensity(): number {
    return this.ambientLightObject?.intensity || 0;
  }

  /**
   * Gets the current directional light intensity
   * @returns Current directional light intensity
   */
  getDirectionalIntensity(): number {
    return this.directionalLightObject?.intensity || 0;
  }

  /**
   * Gets the directional light object for debugging
   * @returns Directional light object
   */
  getDirectionalLight(): THREE.DirectionalLight {
    return this.directionalLightObject;
  }

  /**
   * Gets the ambient light object for debugging
   * @returns Ambient light object
   */
  getAmbientLight(): THREE.AmbientLight {
    return this.ambientLightObject;
  }

  /**
   * Logs current lighting configuration for debugging
   */
  logLightingInfo(): void {
    console.log('=== Lighting Configuration ===');
    console.log(`Ambient Light:`);
    console.log(`  - Color: 0x${this.ambientLight.color.toString(16)}`);
    console.log(`  - Intensity: ${this.ambientLightObject.intensity}`);
    console.log(`Directional Light:`);
    console.log(`  - Color: 0x${this.directionalLight.color.toString(16)}`);
    console.log(`  - Intensity: ${this.directionalLightObject.intensity}`);
    console.log(`  - Position: (${this.directionalLightObject.position.x}, ${this.directionalLightObject.position.y}, ${this.directionalLightObject.position.z})`);
    console.log(`  - Cast Shadow: ${this.directionalLightObject.castShadow}`);

    if (this.directionalLightObject.shadow.camera) {
      const shadowCam = this.directionalLightObject.shadow.camera as THREE.OrthographicCamera;
      console.log(`Shadow Camera:`);
      console.log(`  - Map Size: ${this.directionalLightObject.shadow.mapSize.width}x${this.directionalLightObject.shadow.mapSize.height}`);
      console.log(`  - Near: ${shadowCam.near}, Far: ${shadowCam.far}`);
      console.log(`  - Bounds: left=${shadowCam.left}, right=${shadowCam.right}, top=${shadowCam.top}, bottom=${shadowCam.bottom}`);
      console.log(`  - Bias: ${this.directionalLightObject.shadow.bias}`);
    }
    console.log('==============================');
  }
}
