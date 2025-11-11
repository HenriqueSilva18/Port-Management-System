/* eslint-disable */
import { Vector3Dto } from './vector-3-dto';
import { DimensionsDto } from './dimensions-dto';

export interface WarehouseLayout3DDto {
  id: string;
  name: string;
  position: Vector3Dto;
  dimensions: DimensionsDto;
}
