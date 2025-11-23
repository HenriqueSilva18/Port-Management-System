import { Injectable } from '@angular/core';
import { DockDto } from '../../api/models/dock-dto';
import { DockInputDto } from '../../api/models/dock-input-dto';
import { Dock } from '../../domain/models/dock/dock.entity';
import { VesselType } from '../../domain/models/vessel/vessel-type.entity';
import { Coordinates } from '../../domain/models/shared/coordinates.value-object';
import { Dimensions } from '../../domain/models/shared/dimensions.value-object';

/**
 * DockMapper
 * Maps between DockDto (API layer) and Dock entity (Domain layer)
 */
@Injectable({ providedIn: 'root' })
export class DockMapper {
  /**
   * Convert a DockDto from the API to a Dock domain entity
   * @param dto The DTO from the API
   * @returns A Dock domain entity
   */
  toDomain(dto: DockDto): Dock {
    if (!dto) {
      throw new Error('Cannot map null or undefined DockDto to Dock entity');
    }

    // Create coordinates (using default values since the DTO doesn't provide them)
    // In a real scenario, you might need to fetch these from another source
    const coordinates = new Coordinates(0, 0, 0);

    // Create dimensions from the dock's length and depth
    // Using depth as width, length as depth, and maxDraft as height
    const dimensions = new Dimensions(
      dto.depth || 0,
      dto.maxDraft || 0, // Map maxDraft to height
      dto.length || 0
    );

    // Map allowed vessel type names to VesselType entities
    const allowedVesselTypes = (dto.allowedVesselTypeNames || []).map(
      name => new VesselType(name, name, '')
    );

    return new Dock(
      dto.id || '',
      dto.name || '',
      dto.location || '',
      coordinates,
      dimensions,
      allowedVesselTypes
    );
  }

  /**
   * Convert a Dock domain entity to a DockInputDto for the API
   * @param dock The Dock domain entity
   * @returns A DockInputDto for the API
   */
  toDto(dock: Dock): DockInputDto {
    if (!dock) {
      throw new Error('Cannot map null or undefined Dock entity to DockInputDto');
    }

    return {
      name: dock.name,
      location: dock.location,
      length: dock.dimensions.depth, // Mapping depth dimension to length
      depth: dock.dimensions.width, // Mapping width dimension to depth
      maxDraft: dock.dimensions.height, // Mapping height dimension to maxDraft
      allowedVesselTypeNames: dock.allowedVesselTypes.map(vt => vt.name)
    };
  }

  /**
   * Convert a Dock domain entity to a DockDto (for responses)
   * @param dock The Dock domain entity
   * @returns A DockDto
   */
  toDockDto(dock: Dock): DockDto {
    if (!dock) {
      throw new Error('Cannot map null or undefined Dock entity to DockDto');
    }

    return {
      id: dock.id,
      name: dock.name,
      location: dock.location,
      length: dock.dimensions.depth,
      depth: dock.dimensions.width,
      maxDraft: dock.dimensions.height,
      allowedVesselTypeNames: dock.allowedVesselTypes.map(vt => vt.name)
    };
  }
}
