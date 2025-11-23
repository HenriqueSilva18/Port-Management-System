/* eslint-disable */
import { Vector3Dto } from './vector-3-dto';

export interface DockLayout3DDto {
  id: string;
  name: string;
  position: Vector3Dto;
  rotation: Vector3Dto;
  scale: Vector3Dto;
  berthPosition: Vector3Dto;
}
