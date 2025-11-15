import { Injectable } from '@angular/core';
import { NoIdStorageAreaDto } from '../../api/models/no-id-storage-area-dto';
import { StorageArea } from '../../domain/models/storage/storage-area.entity';
import { StorageAreaType } from '../../domain/models/storage/storage-area-type.entity';
import { Coordinates } from '../../domain/models/shared/coordinates.value-object';
import { Dimensions } from '../../domain/models/shared/dimensions.value-object';

/**
 * StorageMapper
 * Maps between StorageAreaDto (API layer) and StorageArea entity (Domain layer)
 * Note: The API uses NoIdStorageAreaDto which doesn't include an ID field
 */
@Injectable({ providedIn: 'root' })
export class StorageMapper {
  /**
   * Convert a NoIdStorageAreaDto from the API to a StorageArea domain entity
   * @param dto The DTO from the API
   * @param id The ID to assign to the storage area (since the DTO doesn't include it)
   * @returns A StorageArea domain entity
   */
  toDomain(dto: NoIdStorageAreaDto, id: string = ''): StorageArea {
    if (!dto) {
      throw new Error('Cannot map null or undefined NoIdStorageAreaDto to StorageArea entity');
    }

    // Create coordinates (using default values since the DTO doesn't provide them)
    const coordinates = new Coordinates(0, 0, 0);

    // Create dimensions (using default values since the DTO doesn't provide them)
    const dimensions = new Dimensions(10, 10, 10);

    // Create storage area type from the type string
    const storageAreaType = new StorageAreaType(
      dto.type || 'unknown',
      dto.type || 'Unknown',
      ''
    );

    // Convert dock distances object to Map
    const servedDocksDistances = new Map<string, number>();
    if (dto.dockDistances) {
      Object.entries(dto.dockDistances).forEach(([dockId, distance]) => {
        if (distance !== null && distance !== undefined) {
          servedDocksDistances.set(dockId, distance);
        }
      });
    }

    return new StorageArea(
      id || dto.name || '',
      dto.name || '',
      coordinates,
      dimensions,
      dto.maximumCapacityTEUs || 0,
      storageAreaType,
      dto.currentOccupancyTEUs || 0,
      servedDocksDistances
    );
  }

  /**
   * Convert a StorageArea domain entity to a NoIdStorageAreaDto for the API
   * @param storageArea The StorageArea domain entity
   * @returns A NoIdStorageAreaDto for the API
   */
  toDto(storageArea: StorageArea): NoIdStorageAreaDto {
    if (!storageArea) {
      throw new Error('Cannot map null or undefined StorageArea entity to NoIdStorageAreaDto');
    }

    // Convert Map to object for dock distances
    const dockDistances: { [key: string]: number | null } = {};
    storageArea.servedDocksDistances.forEach((distance, dockId) => {
      dockDistances[dockId] = distance;
    });

    return {
      name: storageArea.name,
      location: '', // Not available in domain entity
      type: storageArea.storageAreaType.id,
      maximumCapacityTEUs: storageArea.capacity,
      currentOccupancyTEUs: storageArea.occupancy,
      servedDockIds: storageArea.getServedDockIds(),
      dockDistances: dockDistances
    };
  }

  /**
   * Map a warehouse DTO to a StorageArea domain entity
   * Note: Warehouses are treated as a type of StorageArea in the domain
   * @param dto The warehouse DTO from the API
   * @param id The ID to assign to the warehouse
   * @returns A StorageArea domain entity
   */
  warehouseToDomain(dto: NoIdStorageAreaDto, id: string = ''): StorageArea {
    // Warehouses are mapped the same way as storage areas
    // The distinction is made through the StorageAreaType
    return this.toDomain(dto, id);
  }

  /**
   * Convert a StorageArea domain entity to a warehouse DTO
   * @param storageArea The StorageArea domain entity
   * @returns A NoIdStorageAreaDto for the API
   */
  warehouseToDto(storageArea: StorageArea): NoIdStorageAreaDto {
    // Warehouses are mapped the same way as storage areas
    return this.toDto(storageArea);
  }
}
