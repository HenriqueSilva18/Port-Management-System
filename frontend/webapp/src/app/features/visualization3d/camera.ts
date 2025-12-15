import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Orientation } from './orientation';

/**
 * Camera configuration parameters
 */
export interface CameraParameters {
  target?: THREE.Vector3;
  initialOrientation?: Orientation;
  orientationMin?: Orientation;
  orientationMax?: Orientation;
  initialDistance?: number;
  distanceMin?: number;
  distanceMax?: number;
  initialZoom?: number;
  zoomMin?: number;
  zoomMax?: number;
  initialFov?: number;
  near?: number;
  far?: number;
}

/**
 * Camera class manages perspective camera with mouse-based orbit controls.
 * Based on Basic_Thumb_Raiser pattern with OrbitControls integration.
 *
 * Features:
 * - Right-click drag to orbit around target
 * - Mouse wheel to dolly in/out (zoom)
 * - Smooth camera movements with damping
 * - Configurable distance and zoom limits
 */
export class Camera {
  // Camera objects
  public perspective!: THREE.PerspectiveCamera;
  public orthographic!: THREE.OrthographicCamera;
  public object!: THREE.Camera;
  public controls!: OrbitControls;

  // Camera parameters
  public target: THREE.Vector3;
  public orientation: Orientation;
  public orientationMin: Orientation;
  public orientationMax: Orientation;
  public distance: number;
  public distanceMin: number;
  public distanceMax: number;
  public zoom: number;
  public zoomMin: number;
  public zoomMax: number;
  public initialFov: number;
  public near: number;
  public far: number;

  // Initial state for camera reset (US 4.2.7)
  private initialPosition!: THREE.Vector3;
  private initialTarget!: THREE.Vector3;

  // Window and viewport
  private windowWidth: number;
  private windowHeight: number;
  private aspectRatio: number;
  private initialHalfSize: number;

  /**
   * Creates a new Camera instance
   * @param parameters - Camera configuration parameters
   * @param windowWidth - Initial window width
   * @param windowHeight - Initial window height
   */
  constructor(
    parameters: CameraParameters,
    windowWidth: number,
    windowHeight: number
  ) {
    // Set default parameters
    this.target = parameters.target?.clone() || new THREE.Vector3(0, 0, 0);
    this.orientation = parameters.initialOrientation?.clone() || new Orientation(45, 30);
    this.orientationMin = parameters.orientationMin?.clone() || new Orientation(-180, -89);
    this.orientationMax = parameters.orientationMax?.clone() || new Orientation(180, 89);
    this.distance = parameters.initialDistance || 50;
    this.distanceMin = parameters.distanceMin || 10;
    this.distanceMax = parameters.distanceMax || 200;
    this.zoom = parameters.initialZoom || 1.0;
    this.zoomMin = parameters.zoomMin || 0.5;
    this.zoomMax = parameters.zoomMax || 3.0;
    this.initialFov = parameters.initialFov || 45;
    this.near = parameters.near || 0.1;
    this.far = parameters.far || 1000;

    // Initialize window size
    this.windowWidth = windowWidth;
    this.windowHeight = windowHeight;
    this.aspectRatio = windowWidth / windowHeight;

    // Compute half of the size of the target plane
    this.initialHalfSize = Math.tan(THREE.MathUtils.degToRad(this.initialFov / 2.0)) * this.distance;

    // Create cameras
    this.perspective = new THREE.PerspectiveCamera();
    this.orthographic = new THREE.OrthographicCamera();

    // Initialize camera
    this.initialize();
  }

  /**
   * Initializes the camera with default settings
   */
  initialize(): void {
    // Set initial camera position based on distance and orientation
    const cosH = Math.cos(THREE.MathUtils.degToRad(this.orientation.h));
    const sinH = Math.sin(THREE.MathUtils.degToRad(this.orientation.h));
    const cosV = Math.cos(THREE.MathUtils.degToRad(this.orientation.v));
    const sinV = Math.sin(THREE.MathUtils.degToRad(this.orientation.v));

    // Calculate initial camera position
    const positionX = this.target.x + this.distance * sinH * cosV;
    const positionY = this.target.y + this.distance * sinV;
    const positionZ = this.target.z + this.distance * cosH * cosV;

    this.perspective.position.set(positionX, positionY, positionZ);
    this.orthographic.position.set(positionX, positionY, positionZ);

    // Set up vector (Y-axis up)
    this.perspective.up.set(0, 1, 0);
    this.orthographic.up.set(0, 1, 0);

    // Look at target
    this.perspective.lookAt(this.target);
    this.orthographic.lookAt(this.target);

    // Set projection parameters
    this.setProjectionParameters();

    // Set active camera to perspective
    this.setActiveProjection('perspective');

    // Store initial position and target for reset functionality (US 4.2.7)
    this.initialPosition = this.perspective.position.clone();
    this.initialTarget = this.target.clone();
  }

  /**
   * Sets up OrbitControls for mouse interaction
   * @param domElement - The DOM element to attach controls to (typically the canvas)
   */
  setupControls(domElement: HTMLElement): void {
    this.controls = new OrbitControls(this.object, domElement);

    // Configure controls for right-click orbit and wheel zoom
    this.controls.mouseButtons = {
      LEFT: THREE.MOUSE.PAN,      // Left-click to pan (optional)
      MIDDLE: THREE.MOUSE.DOLLY,  // Middle-click to zoom (optional)
      RIGHT: THREE.MOUSE.ROTATE   // Right-click to orbit
    };

    // Enable smooth camera movements
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;

    // Set distance limits (zoom limits)
    this.controls.minDistance = this.distanceMin;
    this.controls.maxDistance = this.distanceMax;

    // Prevent camera from going below ground (limit vertical rotation)
    this.controls.maxPolarAngle = Math.PI / 2 - 0.1; // Slightly less than 90 degrees

    // Set target
    this.controls.target.copy(this.target);

    // Enable zoom with mouse wheel
    this.controls.enableZoom = true;
    this.controls.zoomSpeed = 1.0;

    // Update controls to apply initial settings
    this.controls.update();
  }

  /**
   * Sets the projection parameters for both perspective and orthographic cameras
   */
  setProjectionParameters(): void {
    let fov: number;
    let left: number, right: number, top: number, bottom: number;

    // Adjust field-of-view based on aspect ratio
    if (this.aspectRatio < 1.0) {
      fov = 2.0 * THREE.MathUtils.radToDeg(
        Math.atan(Math.tan(THREE.MathUtils.degToRad(this.initialFov / 2.0)) / this.aspectRatio)
      );
      right = this.initialHalfSize;
      left = -right;
      top = right / this.aspectRatio;
      bottom = -top;
    } else {
      fov = this.initialFov;
      top = this.initialHalfSize;
      bottom = -top;
      right = top * this.aspectRatio;
      left = -right;
    }

    // Configure perspective camera
    this.perspective.fov = fov;
    this.perspective.aspect = this.aspectRatio;
    this.perspective.near = this.near;
    this.perspective.far = this.far;
    this.perspective.zoom = this.zoom;
    this.perspective.updateProjectionMatrix();

    // Configure orthographic camera
    this.orthographic.left = left;
    this.orthographic.right = right;
    this.orthographic.top = top;
    this.orthographic.bottom = bottom;
    this.orthographic.near = this.near;
    this.orthographic.far = this.far;
    this.orthographic.zoom = this.zoom;
    this.orthographic.updateProjectionMatrix();
  }


  public animateTarget(newTarget: THREE.Vector3, duration: number = 1000): void {
    if (!this.controls) return;

    const startTarget = this.controls.target.clone();
    const startTime = Date.now();

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Easing function (Ease Out Cubic) para movimento suave
      const eased = 1 - Math.pow(1 - progress, 3);

      // Interpolar entre o alvo atual e o novo
      this.controls.target.lerpVectors(startTarget, newTarget, eased);

      this.controls.update();

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    animate();
  }

  /**
   * Animates both camera position and target simultaneously
   * @param newTarget - The new target to look at
   * @param newPosition - The new camera position
   * @param duration - Animation duration in ms
   */
  public animateState(newTarget: THREE.Vector3, newPosition: THREE.Vector3, duration: number = 1000): void {
    if (!this.controls) return;

    const startTarget = this.controls.target.clone();
    const startPosition = this.object.position.clone();
    const startTime = Date.now();

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Easing function (Ease Out Cubic)
      const eased = 1 - Math.pow(1 - progress, 3);

      // Interpolate target
      this.controls.target.lerpVectors(startTarget, newTarget, eased);

      // Interpolate position
      const currentPos = new THREE.Vector3().lerpVectors(startPosition, newPosition, eased);
      this.object.position.copy(currentPos);

      this.controls.update();

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    animate();
  }

  /**
   * Calculates the optimal camera position to fit a bounding box
   * @param box - The bounding box to fit
   * @param offset - Multiplier for the distance (default 1.5 for some padding)
   * @returns The calculated camera position
   */
  public fitToBox(box: THREE.Box3, offset: number = 1.5): THREE.Vector3 {
    const size = new THREE.Vector3();
    box.getSize(size);
    const center = new THREE.Vector3();
    box.getCenter(center);

    const maxSize = Math.max(size.x, size.y, size.z);
    const fitHeightDistance = maxSize / (2 * Math.atan((Math.PI * this.perspective.fov) / 360));
    const fitWidthDistance = fitHeightDistance / this.perspective.aspect;
    const distance = offset * Math.max(fitHeightDistance, fitWidthDistance);

    const direction = this.controls.target.clone()
      .sub(this.object.position)
      .normalize()
      .multiplyScalar(distance);

    return center.clone().sub(direction);
  }

  /**
   * Sets the active camera projection
   * @param projection - 'perspective' or 'orthographic'
   */
  setActiveProjection(projection: 'perspective' | 'orthographic'): void {
    if (projection === 'orthographic') {
      this.object = this.orthographic;
    } else {
      this.object = this.perspective;
    }
  }

  /**
   * Updates the window size and recalculates aspect ratio
   * @param windowWidth - New window width
   * @param windowHeight - New window height
   */
  updateWindowSize(windowWidth: number, windowHeight: number): void {
    this.windowWidth = windowWidth;
    this.windowHeight = windowHeight;
    this.aspectRatio = windowWidth / windowHeight;
    this.setProjectionParameters();
  }

  /**
   * Sets the camera target position
   * @param target - New target position
   */
  setTarget(target: THREE.Vector3): void {
    this.target.copy(target);
    if (this.controls) {
      this.controls.target.copy(this.target);
      this.controls.update();
    }
  }

  /**
   * Updates the camera target by adding an increment
   * @param targetIncrement - Position increment to add to target
   */
  updateTarget(targetIncrement: THREE.Vector3): void {
    this.setTarget(this.target.clone().add(targetIncrement));
  }

  /**
   * Sets the camera orientation (for manual control without OrbitControls)
   * Note: When using OrbitControls, the controls manage camera orientation
   * @param orientation - New orientation (clamped to min/max)
   */
  setOrientation(orientation: Orientation): void {
    this.orientation.copy(orientation).clamp(this.orientationMin, this.orientationMax);

    // Only apply if controls are not active
    if (!this.controls || !this.controls.enabled) {
      const cosH = Math.cos(THREE.MathUtils.degToRad(this.orientation.h));
      const sinH = Math.sin(THREE.MathUtils.degToRad(this.orientation.h));
      const cosV = Math.cos(THREE.MathUtils.degToRad(this.orientation.v));
      const sinV = Math.sin(THREE.MathUtils.degToRad(this.orientation.v));

      const positionX = this.target.x + this.distance * sinH * cosV;
      const positionY = this.target.y + this.distance * sinV;
      const positionZ = this.target.z + this.distance * cosH * cosV;

      this.object.position.set(positionX, positionY, positionZ);
      this.object.lookAt(this.target);
    }
  }

  /**
   * Updates the camera orientation by adding an increment
   * @param orientationIncrement - Orientation increment to add
   */
  updateOrientation(orientationIncrement: Orientation): void {
    this.setOrientation(this.orientation.clone().add(orientationIncrement));
  }

  /**
   * Sets the camera distance from target (for manual control)
   * Note: When using OrbitControls, use minDistance/maxDistance instead
   * @param distance - New distance (clamped to min/max)
   */
  setDistance(distance: number): void {
    this.distance = THREE.MathUtils.clamp(distance, this.distanceMin, this.distanceMax);
  }

  /**
   * Updates the camera distance by adding an increment
   * @param distanceIncrement - Distance increment to add
   */
  updateDistance(distanceIncrement: number): void {
    this.setDistance(this.distance + distanceIncrement);
  }

  /**
   * Sets the camera zoom level
   * @param zoom - New zoom level (clamped to min/max)
   */
  setZoom(zoom: number): void {
    this.zoom = THREE.MathUtils.clamp(zoom, this.zoomMin, this.zoomMax);
    this.perspective.zoom = this.zoom;
    this.perspective.updateProjectionMatrix();
    this.orthographic.zoom = this.zoom;
    this.orthographic.updateProjectionMatrix();
  }

  /**
   * Updates the camera zoom by adding an increment
   * @param zoomIncrement - Zoom increment to add
   */
  updateZoom(zoomIncrement: number): void {
    this.setZoom(this.zoom + zoomIncrement);
  }

  /**
   * Updates the controls (should be called in animation loop if damping is enabled)
   */
  update(): void {
    if (this.controls && this.controls.enabled) {
      this.controls.update();
    }
  }

  /**
   * Reset camera to initial/default position with smooth animation
   * US 4.2.7: Allows users to quickly regain spatial context
   * @param duration - Animation duration in milliseconds (default: 1000ms)
   */
  resetCamera(duration: number = 1000): void {
    if (!this.controls || !this.initialPosition || !this.initialTarget) {
      console.warn('Cannot reset camera: controls or initial state not available');
      return;
    }

    console.log('Resetting camera to initial position...');
    this.animateState(this.initialTarget, this.initialPosition, duration);
  }

  /**
   * Disposes of the controls and cleans up resources
   */
  dispose(): void {
    if (this.controls) {
      this.controls.dispose();
    }
  }
}
