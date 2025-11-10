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

  constructor(parameters: LightsParameters) {
    // Store parameters
    this.ambientLight = parameters.ambientLight;
    this.directionalLight = parameters.directionalLight;

    // Create a group to hold all lights
    this.object = new THREE.Group();

    // Create ambient light for base illumination (Requirement 5.1)
    const ambient = new THREE.AmbientLight(
      this.ambientLight.color,
      this.ambientLight.intensity
    );
    this.object.add(ambient);

    // Create directional light to simulate sunlight (Requirement 5.2)
    const directional = new THREE.DirectionalLight(
      this.directionalLight.color,
      this.directionalLight.intensity
    );
    
    // Position the directional light
    directional.position.set(
      this.directionalLight.position.x,
      this.directionalLight.position.y,
      this.directionalLight.position.z
    );

    // Enable shadow casting (Requirement 5.5, 5.6)
    directional.castShadow = true;

    // Configure shadow properties for directional light
    // These settings ensure good shadow quality while maintaining performance (Requirement 5.7)
    directional.shadow.mapSize.width = 2048;
    directional.shadow.mapSize.height = 2048;
    directional.shadow.camera.near = 0.5;
    directional.shadow.camera.far = 500;
    
    // Set shadow camera bounds to cover the port area
    // This ensures shadows are visible across the entire scene (Requirement 5.8, 5.9)
    // Expanded to cover 500x500 port area
    directional.shadow.camera.left = -300;
    directional.shadow.camera.right = 300;
    directional.shadow.camera.top = 300;
    directional.shadow.camera.bottom = -300;

    // Add directional light to the group
    this.object.add(directional);
  }

  /**
   * Updates the intensity of the ambient light
   * @param intensity New intensity value
   */
  updateAmbientIntensity(intensity: number): void {
    const ambient = this.object.children.find(
      (child) => child instanceof THREE.AmbientLight
    ) as THREE.AmbientLight;
    if (ambient) {
      ambient.intensity = intensity;
    }
  }

  /**
   * Updates the intensity of the directional light
   * @param intensity New intensity value
   */
  updateDirectionalIntensity(intensity: number): void {
    const directional = this.object.children.find(
      (child) => child instanceof THREE.DirectionalLight
    ) as THREE.DirectionalLight;
    if (directional) {
      directional.intensity = intensity;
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
    const directional = this.object.children.find(
      (child) => child instanceof THREE.DirectionalLight
    ) as THREE.DirectionalLight;
    if (directional) {
      directional.position.set(x, y, z);
    }
  }
}
