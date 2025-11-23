import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';

/**
 * Ocean class for creating realistic water surface
 * Based on Three.js WebGL ocean example
 * 
 * Parameters:
 * - size: Size of the ocean plane (width and height)
 * - waterColor: Color of the water
 * - sunColor: Color of the sun reflection
 * - distortionScale: Scale of the water distortion
 * - sunDirection: Direction of the sun for reflections
 */

interface OceanParameters {
  size?: number;
  waterColor?: number;
  sunColor?: number;
  distortionScale?: number;
  sunDirection?: { x: number; y: number; z: number };
}

export default class Ocean {
  object: Water;
  private size: number;
  private waterColor: number;
  private sunColor: number;
  private distortionScale: number;
  private sunDirection: THREE.Vector3;

  constructor(parameters: OceanParameters = {}) {
    // Set default parameters
    this.size = parameters.size ?? 10000;
    this.waterColor = parameters.waterColor ?? 0x001e0f;
    this.sunColor = parameters.sunColor ?? 0xffffff;
    this.distortionScale = parameters.distortionScale ?? 3.7;
    this.sunDirection = new THREE.Vector3(
      parameters.sunDirection?.x ?? 0.70707,
      parameters.sunDirection?.y ?? 0.70707,
      parameters.sunDirection?.z ?? 0
    );

    // Create water geometry
    const waterGeometry = new THREE.PlaneGeometry(this.size, this.size);

    // Create water material with shader
    this.object = new Water(waterGeometry, {
      textureWidth: 512,
      textureHeight: 512,
      waterNormals: this.createWaterNormalsTexture(),
      sunDirection: this.sunDirection,
      sunColor: this.sunColor,
      waterColor: this.waterColor,
      distortionScale: this.distortionScale,
      fog: false
    });

    // Rotate to be horizontal
    this.object.rotation.x = -Math.PI / 2;
  }

  /**
   * Creates a water normals texture for the water shader
   * This generates a procedural normal map for water ripples
   */
  private createWaterNormalsTexture(): THREE.Texture {
    const loader = new THREE.TextureLoader();
    
    // Try to load the water normals texture from three.js examples
    // If not available, we'll create a basic one
    try {
      const texture = loader.load(
        'https://threejs.org/examples/textures/waternormals.jpg'
      );
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      return texture;
    } catch (error) {
      console.warn('Could not load water normals texture, using fallback');
      // Create a simple fallback texture
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const context = canvas.getContext('2d')!;
      
      // Fill with a neutral normal map color (128, 128, 255)
      context.fillStyle = '#8080ff';
      context.fillRect(0, 0, 512, 512);
      
      const texture = new THREE.CanvasTexture(canvas);
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      return texture;
    }
  }

  /**
   * Updates the ocean animation
   * Should be called in the animation loop
   * @param deltaTime Time elapsed since last frame
   */
  update(deltaTime: number): void {
    if (this.object.material && 'uniforms' in this.object.material) {
      const material = this.object.material as THREE.ShaderMaterial;
      if (material.uniforms['time']) {
        material.uniforms['time'].value += deltaTime;
      }
    }
  }

  /**
   * Updates the sun direction for reflections
   * @param x X component
   * @param y Y component
   * @param z Z component
   */
  updateSunDirection(x: number, y: number, z: number): void {
    this.sunDirection.set(x, y, z);
    if (this.object.material && 'uniforms' in this.object.material) {
      const material = this.object.material as THREE.ShaderMaterial;
      if (material.uniforms['sunDirection']) {
        material.uniforms['sunDirection'].value.copy(this.sunDirection);
      }
    }
  }

  /**
   * Updates the water color
   * @param color New water color (hex)
   */
  updateWaterColor(color: number): void {
    this.waterColor = color;
    if (this.object.material && 'uniforms' in this.object.material) {
      const material = this.object.material as THREE.ShaderMaterial;
      if (material.uniforms['waterColor']) {
        material.uniforms['waterColor'].value.setHex(color);
      }
    }
  }

  /**
   * Updates the distortion scale (wave intensity)
   * @param scale New distortion scale
   */
  updateDistortionScale(scale: number): void {
    this.distortionScale = scale;
    if (this.object.material && 'uniforms' in this.object.material) {
      const material = this.object.material as THREE.ShaderMaterial;
      if (material.uniforms['distortionScale']) {
        material.uniforms['distortionScale'].value = scale;
      }
    }
  }

  /**
   * Sets the ocean position
   * @param x X coordinate
   * @param y Y coordinate (typically negative to place below ground)
   * @param z Z coordinate
   */
  setPosition(x: number, y: number, z: number): void {
    this.object.position.set(x, y, z);
  }
}
