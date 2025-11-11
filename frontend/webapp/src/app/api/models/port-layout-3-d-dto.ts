/* eslint-disable */
import { DockLayout3DDto } from './dock-layout-3-d-dto';
import { StorageAreaLayout3DDto } from './storage-area-layout-3-d-dto';
import { WarehouseLayout3DDto } from './warehouse-layout-3-d-dto';

export interface PortLayout3DDto {
  docks: Array<DockLayout3DDto>;
  storageAreas: Array<StorageAreaLayout3DDto>;
  warehouses: Array<WarehouseLayout3DDto>;
}
