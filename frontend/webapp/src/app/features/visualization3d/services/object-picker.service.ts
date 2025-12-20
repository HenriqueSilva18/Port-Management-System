import { Injectable } from '@angular/core';
import * as THREE from 'three';

export interface PickableObject {
  type: 'dock' | 'yard' | 'warehouse' | 'vessel' | 'crane' | 'container';
  id: string;
  name: string;
  mesh: THREE.Group;
  data: any;
}

@Injectable({
  providedIn: 'root'
})
export class ObjectPickerService {
  private raycaster = new THREE.Raycaster();
  private mouse = new THREE.Vector2();
  private pickableObjects: PickableObject[] = [];

  /**
   * Register an object as pickable
   */
  registerObject(obj: PickableObject): void {
    this.pickableObjects.push(obj);
    // Add userData to the mesh for identification
    obj.mesh.userData = {
      pickable: true,
      type: obj.type,
      id: obj.id,
      name: obj.name,
      data: obj.data
    };
  }

  /**
   * Remove an object from the pickable objects by ID
   */
  removeObject(id: string): void {
    this.pickableObjects = this.pickableObjects.filter(obj => obj.id !== id);
  }

  /**
   * Clear all registered objects
   */
  clearObjects(): void {
    this.pickableObjects = [];
  }

  /**
   * Pick an object at the given screen coordinates
   * @param x Screen X coordinate
   * @param y Screen Y coordinate
   * @param camera The camera
   * @param canvas The canvas element
   * @returns The picked object or null
   */
  pickObject(
    x: number,
    y: number,
    camera: THREE.Camera,
    canvas: HTMLCanvasElement
  ): PickableObject | null {
    // Calculate mouse position in normalized device coordinates (-1 to +1)
    const rect = canvas.getBoundingClientRect();
    this.mouse.x = ((x - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((y - rect.top) / rect.height) * 2 + 1;

    // Update the raycaster
    this.raycaster.setFromCamera(this.mouse, camera);

    // Get all meshes from pickable objects
    const meshes: THREE.Object3D[] = [];
    this.pickableObjects.forEach(obj => {
      obj.mesh.traverse((child) => {
        if (child instanceof THREE.Mesh || child instanceof THREE.LineSegments) {
          meshes.push(child);
        }
      });
    });

    // Check for intersections
    const intersects = this.raycaster.intersectObjects(meshes, false);

    if (intersects.length > 0) {
      // Find the parent group with userData
      let current: THREE.Object3D | null = intersects[0].object;
      while (current) {
        if (current.userData && current.userData['pickable']) {
          // Found a pickable object
          return this.pickableObjects.find(obj => obj.id === current!.userData['id']) || null;
        }
        current = current.parent;
      }
    }

    return null;
  }
}
