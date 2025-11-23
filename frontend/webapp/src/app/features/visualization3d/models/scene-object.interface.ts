/**
 * Scene Object Models
 * Defines the structure for 3D scene objects
 */

import * as THREE from 'three';

export interface SceneObject {
  id: string;
  type: 'dock' | 'vessel' | 'crane' | 'container_yard' | 'warehouse';
  mesh: THREE.Group;
  data: any;  // Original API data
  position: THREE.Vector3;
}
