import * as THREE from 'three';

/**
 * SceneManager manages the Three.js scene lifecycle and renderer.
 * Handles scene initialization, rendering, resizing, and cleanup.
 */
export class SceneManager {
  public scene!: THREE.Scene;
  public renderer!: THREE.WebGLRenderer;
  private animationFrameId: number | null = null;
  private renderCallback?: () => void;

  /**
   * Initializes the Three.js scene and WebGL renderer
   * @param canvas - The HTML canvas element to render to
   * @param enableShadows - Whether to enable shadow rendering (default: true)
   */
  initialize(canvas: HTMLCanvasElement, enableShadows: boolean = true): void {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    // Initialize scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87CEEB); // Sky blue background

    // Initialize WebGL renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Limit for performance

    // Enable shadow support if requested
    if (enableShadows) {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap; // Soft shadows
    }
  }

  /**
   * Renders the scene with the provided camera
   * @param camera - The camera to render from
   */
  render(camera: THREE.Camera): void {
    if (!this.renderer || !this.scene) {
      console.warn('SceneManager: Cannot render - scene or renderer not initialized');
      return;
    }
    this.renderer.render(this.scene, camera);
  }

  /**
   * Starts the animation loop for continuous rendering
   * @param camera - The camera to render from
   * @param callback - Optional callback to execute before each render
   */
  startAnimationLoop(camera: THREE.Camera, callback?: () => void): void {
    this.renderCallback = callback;
    
    const animate = () => {
      this.animationFrameId = requestAnimationFrame(animate);
      
      // Execute callback if provided (for updates, controls, etc.)
      if (this.renderCallback) {
        this.renderCallback();
      }
      
      this.render(camera);
    };
    
    animate();
  }

  /**
   * Stops the animation loop
   */
  stopAnimationLoop(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * Handles window/canvas resize events
   * @param width - New width
   * @param height - New height
   * @param camera - Camera to update (if PerspectiveCamera or OrthographicCamera)
   */
  resize(width: number, height: number, camera?: THREE.Camera): void {
    if (!this.renderer) {
      console.warn('SceneManager: Cannot resize - renderer not initialized');
      return;
    }

    // Update renderer size
    this.renderer.setSize(width, height);

    // Update camera aspect ratio if it's a PerspectiveCamera
    if (camera && camera instanceof THREE.PerspectiveCamera) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
    
    // Update camera projection if it's an OrthographicCamera
    if (camera && camera instanceof THREE.OrthographicCamera) {
      const aspect = width / height;
      camera.left = -aspect;
      camera.right = aspect;
      camera.updateProjectionMatrix();
    }
  }

  /**
   * Adds an object to the scene
   * @param object - The Three.js object to add
   */
  addObject(object: THREE.Object3D): void {
    if (!this.scene) {
      console.warn('SceneManager: Cannot add object - scene not initialized');
      return;
    }
    this.scene.add(object);
  }

  /**
   * Removes an object from the scene
   * @param object - The Three.js object to remove
   */
  removeObject(object: THREE.Object3D): void {
    if (!this.scene) {
      console.warn('SceneManager: Cannot remove object - scene not initialized');
      return;
    }
    this.scene.remove(object);
  }

  /**
   * Cleans up resources and disposes of the renderer
   * Should be called when the component is destroyed
   */
  dispose(): void {
    // Stop animation loop
    this.stopAnimationLoop();

    // Dispose of all objects in the scene
    if (this.scene) {
      this.scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          // Dispose geometry
          if (object.geometry) {
            object.geometry.dispose();
          }

          // Dispose materials
          if (object.material) {
            if (Array.isArray(object.material)) {
              object.material.forEach(material => this.disposeMaterial(material));
            } else {
              this.disposeMaterial(object.material);
            }
          }
        }
      });

      // Clear the scene
      while (this.scene.children.length > 0) {
        this.scene.remove(this.scene.children[0]);
      }
    }

    // Dispose renderer
    if (this.renderer) {
      this.renderer.dispose();
    }
  }

  /**
   * Helper method to dispose of a material and its textures
   * @param material - The material to dispose
   */
  private disposeMaterial(material: THREE.Material): void {
    // Dispose textures
    Object.keys(material).forEach(key => {
      const value = (material as any)[key];
      if (value && typeof value === 'object' && 'minFilter' in value) {
        // It's a texture
        value.dispose();
      }
    });

    // Dispose material
    material.dispose();
  }

  /**
   * Gets the current renderer size
   * @returns Object with width and height
   */
  getSize(): { width: number; height: number } {
    if (!this.renderer) {
      return { width: 0, height: 0 };
    }
    const size = new THREE.Vector2();
    this.renderer.getSize(size);
    return { width: size.x, height: size.y };
  }

  /**
   * Sets the scene background color
   * @param color - Color value (hex number or THREE.Color)
   */
  setBackgroundColor(color: number | THREE.Color): void {
    if (!this.scene) {
      console.warn('SceneManager: Cannot set background - scene not initialized');
      return;
    }
    this.scene.background = color instanceof THREE.Color ? color : new THREE.Color(color);
  }
}
