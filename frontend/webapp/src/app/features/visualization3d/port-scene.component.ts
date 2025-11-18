﻿import { Component, OnInit, OnDestroy, ElementRef, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GetPortLayoutUseCase } from '@app/application/use-cases/visualization/get-port-layout.use-case';
import { Dock } from '@app/domain/models/dock/dock.entity';
import { StorageArea } from '@app/domain/models/storage/storage-area.entity';
import { PhysicalResource } from '@app/domain/models/resource/physical-resource.entity';
import { Cranes } from './cranes';
import { DockLayoutDto } from './models/port-layout.interface';

/**
 * PortSceneComponent
 * Main 3D visualization component for the port
 * Uses application layer use cases and domain entities
 */
@Component({
  selector: 'app-port-scene',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="visualization-container">
      <canvas #rendererCanvas></canvas>
      <div class="loading-overlay" *ngIf="loading">
        <p>Loading port layout...</p>
      </div>
      <div class="error-overlay" *ngIf="error">
        <p>{{ error }}</p>
      </div>
    </div>
  `,
  styles: [`
    .visualization-container {
      position: relative;
      width: 100%;
      height: 100vh;
    }

    canvas {
      display: block;
      width: 100%;
      height: 100%;
    }

    .loading-overlay,
    .error-overlay {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: rgba(0, 0, 0, 0.8);
      color: white;
      padding: 20px;
      border-radius: 8px;
      font-size: 18px;
    }

    .error-overlay {
      background: rgba(139, 0, 0, 0.8);
    }
  `]
})
export class PortSceneComponent implements OnInit, OnDestroy {
  @ViewChild('rendererCanvas', { static: true }) rendererCanvas!: ElementRef<HTMLCanvasElement>;

  private getPortLayoutUseCase = inject(GetPortLayoutUseCase);

  // Three.js core objects
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private controls!: OrbitControls;

  // Port elements
  private cranes!: Cranes;
  private dockLayouts: Map<string, DockLayoutDto> = new Map();
  private storageAreaLayouts: Map<string, any> = new Map();

  // Animation
  private animationFrameId?: number;

  // State
  loading = true;
  error: string | null = null;

  ngOnInit(): void {
    this.initScene();
    this.loadPortLayout();
    this.animate();
  }

  ngOnDestroy(): void {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    this.cleanup();
  }

  /**
   * Initialize the Three.js scene, camera, renderer, and controls
   */
  private initScene(): void {
    // Create scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb); // Sky blue

    // Create camera
    const canvas = this.rendererCanvas.nativeElement;
    const aspect = canvas.clientWidth / canvas.clientHeight;
    this.camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 2000);
    this.camera.position.set(200, 150, 200);
    this.camera.lookAt(0, 0, 0);

    // Create renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true
    });
    this.renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Create controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.maxPolarAngle = Math.PI / 2;

    // Add lights
    this.addLights();

    // Add ground
    this.addGround();

    // Handle window resize
    window.addEventListener('resize', this.onWindowResize.bind(this));
  }

  /**
   * Add lighting to the scene
   */
  private addLights(): void {
    // Ambient light
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);

    // Directional light (sun)
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(100, 200, 100);
    directionalLight.castShadow = true;
    directionalLight.shadow.camera.left = -200;
    directionalLight.shadow.camera.right = 200;
    directionalLight.shadow.camera.top = 200;
    directionalLight.shadow.camera.bottom = -200;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 500;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    this.scene.add(directionalLight);
  }

  /**
   * Add ground plane to the scene
   */
  private addGround(): void {
    const groundGeometry = new THREE.PlaneGeometry(1000, 1000);
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: 0x228b22,
      roughness: 0.8,
      metalness: 0.2
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  /**
   * Load port layout data using the application layer use case
   */
  private loadPortLayout(): void {
    this.loading = true;
    this.error = null;

    this.getPortLayoutUseCase.execute().subscribe({
      next: (portLayout) => {
        console.log('Port layout loaded:', portLayout);
        this.createPortVisualization(portLayout.docks, portLayout.storageAreas, portLayout.resources);
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading port layout:', err);
        this.error = 'Failed to load port layout';
        this.loading = false;
      }
    });
  }

  /**
   * Create 3D visualization from domain entities
   */
  private createPortVisualization(
    docks: Dock[],
    storageAreas: StorageArea[],
    resources: PhysicalResource[]
  ): void {
    // Create docks
    docks.forEach(dock => this.createDock(dock));

    // Create storage areas
    storageAreas.forEach(area => this.createStorageArea(area));

    // Create cranes and other resources
    this.cranes = new Cranes(this.dockLayouts, this.storageAreaLayouts);

    // Filter resources to only cranes (or other physical resources)
    const craneResources = resources.filter(r =>
      r.type?.toLowerCase().includes('crane') ||
      r.type?.toLowerCase().includes('sts') ||
      r.type?.toLowerCase().includes('rtg')
    );

    // Convert domain entities to DTOs for the Cranes class
    const resourceDtos = craneResources.map(r => this.convertResourceToDto(r));
    this.cranes.createCranesFromResources(resourceDtos);

    this.scene.add(this.cranes.object);

    console.log(`Created ${docks.length} docks, ${storageAreas.length} storage areas, ${craneResources.length} cranes`);
  }

  /**
   * Create a 3D dock from domain entity
   */
  private createDock(dock: Dock): void {
    const length = dock.dimensions?.depth ?? 100;
    const width = dock.dimensions?.width ?? 20;
    const height = 2;

    // Create dock geometry
    const geometry = new THREE.BoxGeometry(length, height, width);
    const material = new THREE.MeshStandardMaterial({
      color: 0x8b4513,
      roughness: 0.7,
      metalness: 0.3
    });
    const dockMesh = new THREE.Mesh(geometry, material);

    // Position dock using coordinates from domain entity
    const x = dock.coordinates?.x ?? 0;
    const y = dock.coordinates?.y ?? height / 2;
    const z = dock.coordinates?.z ?? 0;

    dockMesh.position.set(x, y, z);
    dockMesh.castShadow = true;
    dockMesh.receiveShadow = true;
    dockMesh.name = `Dock_${dock.id}`;

    this.scene.add(dockMesh);

    // Store dock layout for crane positioning
    this.dockLayouts.set(dock.id, {
      id: dock.id,
      name: dock.name || dock.id,
      length: length,
      position: { x, y, z },
      scale: { x: length / 100, y: height / 2, z: width / 20 },
      rotation: { x: 0, y: 0, z: 0 },
      berthPosition: { x, y, z }
    });

    // Add label
    this.createLabel(dock.name || dock.id, dockMesh, height + 5);
  }

  /**
   * Create a 3D storage area from domain entity
   */
  private createStorageArea(area: StorageArea): void {
    const width = area.dimensions?.width ?? 50;
    const depth = area.dimensions?.depth ?? 50;
    const height = 1;

    // Create storage area geometry
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const material = new THREE.MeshStandardMaterial({
      color: 0x808080,
      roughness: 0.8,
      metalness: 0.2
    });
    const areaMesh = new THREE.Mesh(geometry, material);

    // Position storage area using coordinates from domain entity
    const x = area.coordinates?.x ?? 0;
    const y = area.coordinates?.y ?? height / 2;
    const z = area.coordinates?.z ?? 0;

    areaMesh.position.set(x, y, z);
    areaMesh.receiveShadow = true;
    areaMesh.name = `StorageArea_${area.id}`;

    this.scene.add(areaMesh);

    // Store storage area layout for crane positioning
    this.storageAreaLayouts.set(area.id, {
      position: { x, y, z },
      dimensions: { width, height, depth }
    });

    // Add label
    this.createLabel(area.name || area.id, areaMesh, height + 5);
  }

  /**
   * Create a text label for a 3D object
   */
  private createLabel(text: string, parent: THREE.Mesh, height: number): void {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return;

    canvas.width = 512;
    canvas.height = 128;

    context.fillStyle = 'rgba(0, 0, 0, 0.7)';
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.font = 'bold 48px Arial';
    context.fillStyle = '#FFFFFF';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, canvas.width / 2, canvas.height / 2);

    const texture = new THREE.CanvasTexture(canvas);
    const spriteMaterial = new THREE.SpriteMaterial({
      map: texture,
      transparent: true
    });

    const sprite = new THREE.Sprite(spriteMaterial);
    sprite.scale.set(20, 5, 1);
    sprite.position.set(parent.position.x, parent.position.y + height, parent.position.z);
    this.scene.add(sprite);
  }

  /**
   * Convert domain PhysicalResource entity to DTO for Cranes class
   * This is a temporary adapter until Cranes class is refactored
   */
  private convertResourceToDto(resource: PhysicalResource): any {
    return {
      id: resource.id,
      code: resource.name, // Use name as code for display
      type: resource.type,
      status: resource.status,
      assignedArea: resource.assignedArea,
      qualifications: [] // Not available in current domain entity
    };
  }

  /**
   * Animation loop
   */
  private animate(): void {
    this.animationFrameId = requestAnimationFrame(() => this.animate());
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Handle window resize
   */
  private onWindowResize(): void {
    const canvas = this.rendererCanvas.nativeElement;
    this.camera.aspect = canvas.clientWidth / canvas.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(canvas.clientWidth, canvas.clientHeight);
  }

  /**
   * Cleanup Three.js resources
   */
  private cleanup(): void {
    window.removeEventListener('resize', this.onWindowResize.bind(this));

    if (this.cranes) {
      this.cranes.dispose();
    }

    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        if (Array.isArray(object.material)) {
          object.material.forEach(material => material.dispose());
        } else {
          object.material.dispose();
        }
      }
    });

    this.renderer.dispose();
    this.controls.dispose();
  }
}
