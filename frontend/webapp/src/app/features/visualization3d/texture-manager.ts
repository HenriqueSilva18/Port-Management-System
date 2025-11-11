/**
 * TextureManager
 * Manages texture loading, caching, and material creation for 3D objects
 */

import * as THREE from 'three';
import { TextureConfigDto } from './models';

export class TextureManager {
  private textureLoader: THREE.TextureLoader;
  private textureCache: Map<string, THREE.Texture>;

  constructor() {
    this.textureLoader = new THREE.TextureLoader();
    this.textureCache = new Map();
  }

  /**
   * Load a texture from URL with caching
   * @param url - Texture URL or base64 data
   * @returns Promise resolving to texture or null on error
   */
  loadTexture(url: string): Promise<THREE.Texture | null> {
    // Check cache first
    if (this.textureCache.has(url)) {
      return Promise.resolve(this.textureCache.get(url)!);
    }

    return new Promise((resolve) => {
      this.textureLoader.load(
        url,
        (texture) => {
          // Cache the loaded texture
          this.textureCache.set(url, texture);
          resolve(texture);
        },
        undefined,
        (error) => {
          console.warn(`Failed to load texture from ${url}:`, error);
          resolve(null);
        }
      );
    });
  }

  /**
   * Create a material with multiple texture maps
   * @param config - Texture configuration from backend
   * @returns Promise resolving to configured material
   */
  async createMaterial(config: TextureConfigDto): Promise<THREE.MeshStandardMaterial> {
    // Load all textures in parallel
    const [colorMap, roughnessMap, bumpMap, normalMap] = await Promise.all([
      this.loadTexture(config.colorMap),
      config.roughnessMap ? this.loadTexture(config.roughnessMap) : Promise.resolve(null),
      config.bumpMap ? this.loadTexture(config.bumpMap) : Promise.resolve(null),
      config.normalMap ? this.loadTexture(config.normalMap) : Promise.resolve(null),
    ]);

    // Apply texture repeat values
    const applyRepeat = (texture: THREE.Texture | null) => {
      if (texture) {
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(config.repeat.u, config.repeat.v);
      }
    };

    applyRepeat(colorMap);
    applyRepeat(roughnessMap);
    applyRepeat(bumpMap);
    applyRepeat(normalMap);

    // Create material with all maps
    const material = new THREE.MeshStandardMaterial({
      color: colorMap ? 0xffffff : config.baseColor,
      map: colorMap,
      roughnessMap: roughnessMap || undefined,
      bumpMap: bumpMap || undefined,
      normalMap: normalMap || undefined,
      metalness: config.metalness ?? 0.0,
      roughness: config.roughness ?? 0.8,
    });

    return material;
  }

  /**
   * Apply textures to an existing mesh
   * @param mesh - Target mesh to apply textures to
   * @param config - Texture configuration from backend
   * @returns Promise that resolves when textures are applied
   */
  async applyTexturesToMesh(mesh: THREE.Mesh, config: TextureConfigDto): Promise<void> {
    const material = await this.createMaterial(config);
    
    // Dispose old material if it exists
    if (mesh.material instanceof THREE.Material) {
      mesh.material.dispose();
    }
    
    // Apply new material
    mesh.material = material;
    mesh.material.needsUpdate = true;
  }

  /**
   * Dispose all cached textures and clean up resources
   */
  dispose(): void {
    // Dispose all cached textures
    this.textureCache.forEach((texture) => {
      texture.dispose();
    });
    
    // Clear the cache
    this.textureCache.clear();
  }
}
