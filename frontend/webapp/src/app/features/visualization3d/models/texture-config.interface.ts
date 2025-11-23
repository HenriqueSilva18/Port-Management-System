/**
 * Texture Configuration Models
 * Defines the structure for texture and material configuration
 */

import * as THREE from 'three';

export interface TextureConfigDto {
  id: number;
  objectType: string;
  objectId?: string;
  colorMap: string;
  roughnessMap?: string;
  bumpMap?: string;
  normalMap?: string;
  repeatU: number;
  repeatV: number;
  baseColor: string;
  metalness?: number;
  roughness?: number;
}

export interface TextureSet {
  colorMap: THREE.Texture;
  roughnessMap?: THREE.Texture;
  bumpMap?: THREE.Texture;
  normalMap?: THREE.Texture;
}
