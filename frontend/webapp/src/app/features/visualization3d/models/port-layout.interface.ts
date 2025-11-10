/**
 */

export interface DockLayoutDto {
  id: string;
  length?: number;
  scale: {
    x: number;
    y: number;
    z: number;
  };
  rotation: {
    x: number;
    y: number;
    z: number;
  };
  berthPosition: {
    x: number;
    y: number;
    z: number;
  }
}

export interface Vector3Dto {
  x: number;
  y: number;
  z: number;
}

export interface DimensionsDto {
  width: number;
  height: number;
  depth: number;
}

export interface DockLayoutDto {
  id: string;
  position: Vector3Dto;
  rotation: Vector3Dto;
  scale: Vector3Dto;
  berthPosition: Vector3Dto;  // Where vessels dock
}

export interface StorageAreaLayoutDto {
  id: string;
  position: Vector3Dto;
  dimensions: DimensionsDto;
  type: 'container_yard' | 'warehouse';
}

export interface WarehouseLayoutDto {
  id: string;
  position: Vector3Dto;
  dimensions: DimensionsDto;
}

export interface PortLayoutDto {
  docks: DockLayoutDto[];
  storageAreas: StorageAreaLayoutDto[];
  warehouses: WarehouseLayoutDto[];
  defaultVesselPosition: Vector3Dto;
}
