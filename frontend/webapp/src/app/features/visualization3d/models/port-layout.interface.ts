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
  name: string;
  position: Vector3Dto;
  rotation: Vector3Dto;
  scale: Vector3Dto;
  berthPosition: Vector3Dto;  // Where vessels dock
  
  // Dock properties from database (optional until API models are regenerated)
  location?: string;
  length?: number;
  depth?: number;
  maxDraft?: number;
  allowedVesselTypeNames?: string[];
}

export interface StorageAreaLayoutDto {
  id: string;
  name: string;
  position: Vector3Dto;
  dimensions: DimensionsDto;
  type: string;  // 'container_yard' or 'warehouse'
  
  // Storage area properties from database (optional until API models are regenerated)
  location?: string;
  maximumCapacityTEUs?: number;
  currentOccupancyTEUs?: number;
  availableCapacityTEUs?: number;
  occupancyPercentage?: number;
  servedDockIds?: string[];
}

export interface WarehouseLayoutDto {
  id: string;
  name: string;
  position: Vector3Dto;
  dimensions: DimensionsDto;
  
  // Warehouse properties from database (same as storage area, optional until API models are regenerated)
  location?: string;
  maximumCapacityTEUs?: number;
  currentOccupancyTEUs?: number;
  availableCapacityTEUs?: number;
  occupancyPercentage?: number;
  servedDockIds?: string[];
}

export interface PortLayoutDto {
  docks: DockLayoutDto[];
  storageAreas: StorageAreaLayoutDto[];
  warehouses: WarehouseLayoutDto[];
  defaultVesselPosition: Vector3Dto;
}
