import { Component, OnInit, OnDestroy, ElementRef, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GetPortLayoutUseCase } from '@app/application/use-cases/visualization/get-port-layout.use-case';
import { Dock } from '@app/domain/models/dock/dock.entity';
import { StorageArea } from '@app/domain/models/storage/storage-area.entity';
import { PhysicalResource } from '@app/domain/models/resource/physical-resource.entity';
import { Cranes } from './cranes';
import { DockLayoutDto } from './models/port-layout.interface';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import Lights from './lights';
import { ObjectPickerService } from './services/object-picker.service';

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
        <p>{{ t.translate('loading_port_layout') }}</p>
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
	private objectPickerService = inject(ObjectPickerService);
	t = inject(TRANSLATION_SERVICE_TOKEN);

	// Three.js core objects
	private scene!: THREE.Scene;
	private camera!: THREE.PerspectiveCamera;
	private renderer!: THREE.WebGLRenderer;
	private controls!: OrbitControls;

	// Port elements
	private lights!: Lights;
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

		// Handle user input
		this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown.bind(this));

		// Handle window resize
		window.addEventListener('resize', this.onWindowResize.bind(this));
	}

	/**
	 * Add lighting to the scene
	 */
	private addLights(): void {
		this.lights = new Lights({
			ambientLight: {
				color: 0xffffff,
				intensity: 0.6
			},
			directionalLight: {
				color: 0xffffff,
				intensity: 0.8,
				position: { x: 100, y: 200, z: 100 }
			}
		});
		this.scene.add(this.lights.object);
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
				// Clear existing pickable objects when reloading
				this.objectPickerService.clearObjects();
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

		// Register cranes with object picker
		this.cranes.cranes.forEach((mesh, code) => {
			const data = this.cranes.getCraneData(code);
			this.objectPickerService.registerObject({
				type: 'crane',
				id: code,
				name: code,
				mesh: mesh,
				data: data
			});
		});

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

		// Create a group to handle selection better (mesh + label potentially)
		const dockGroup = new THREE.Group();
		dockGroup.add(dockMesh);
		dockGroup.position.copy(dockMesh.position);
		dockMesh.position.set(0, 0, 0); // Reset mesh position relative to group

		this.scene.add(dockGroup);

		this.objectPickerService.registerObject({
			type: 'dock',
			id: dock.id,
			name: dock.name || dock.id,
			mesh: dockGroup,
			data: dock
		});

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
		this.createLabel(dock.name || dock.id, dockGroup, height + 5);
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

		// Create group
		const areaGroup = new THREE.Group();
		areaGroup.add(areaMesh);
		areaGroup.position.copy(areaMesh.position);
		areaMesh.position.set(0, 0, 0);

		this.scene.add(areaGroup);

		this.objectPickerService.registerObject({
			type: 'warehouse', // Mapping 'storage' to 'warehouse' or 'yard' as per ObjectPicker types
			id: area.id,
			name: area.name || area.id,
			mesh: areaGroup,
			data: area
		});

		// Store storage area layout for crane positioning
		this.storageAreaLayouts.set(area.id, {
			position: { x, y, z },
			dimensions: { width, height, depth }
		});

		// Add label
		this.createLabel(area.name || area.id, areaGroup, height + 5);
	}

	/**
	 * Create a text label for a 3D object
	 */
	private createLabel(text: string, parent: THREE.Object3D, height: number): void {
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
		// If parent is a Group, we add to it, so position is relative.
		// If we use the previous logic where parent was Mesh in Scene, we used parent.position.
		// Now parent is the Group, so we set position relative to 0,0,0 of the group
		sprite.position.set(0, height, 0);
		parent.add(sprite);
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
	 * Handle pointer down event for object selection
	 */
	private onPointerDown(event: PointerEvent): void {
		const picked = this.objectPickerService.pickObject(
			event.clientX,
			event.clientY,
			this.camera,
			this.rendererCanvas.nativeElement
		);

		if (picked) {
			console.log('Picked object:', picked.name);
			// Calculate target position (center of the object)
			const targetPosition = new THREE.Vector3();
			picked.mesh.getWorldPosition(targetPosition);

			// Position spotlight above the object
			const spotlightPosition = targetPosition.clone().add(new THREE.Vector3(0, 50, 0));

			this.lights.updateSelectionSpotlight(spotlightPosition, targetPosition, true);
		} else {
			// Deselect
			this.lights.updateSelectionSpotlight(new THREE.Vector3(), new THREE.Vector3(), false);
		}
	}

	/**
	 * Cleanup Three.js resources
	 */
	private cleanup(): void {
		window.removeEventListener('resize', this.onWindowResize.bind(this));
		this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown.bind(this));

		this.objectPickerService.clearObjects();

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
