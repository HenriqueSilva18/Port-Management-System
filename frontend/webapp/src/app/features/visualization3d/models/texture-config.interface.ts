/**
 * Texture Configuration Models
 * Defines the structure for texture and material configuration
 */

import * as THREE from 'three';

export interface TextureConfigDto {
  objectType: 'dock' | 'vessel' | 'crane' | 'container_yard' | 'warehouse';
  objectId?: string;       // Optional: specific object ID
  colorMap: string;        // URL or base64
  roughnessMap?: string;
  bumpMap?: string;
  normalMap?: string;
  repeat: { u: number; v: number };
  baseColor: string;       // Hex color for base material
  metalness?: number;
  roughness?: number;
}

export interface TextureSet {
  colorMap: THREE.Texture;
  roughnessMap?: THREE.Texture;
  bumpMap?: THREE.Texture;
  normalMap?: THREE.Texture;
}
