import { Injectable } from '@angular/core';
import { VesselRecordDto } from '../../api/models/vessel-record-dto';
import { VesselTypeDto } from '../../api/models/vessel-type-dto';
import { Vessel } from '../../domain/models/vessel/vessel.entity';
import { VesselType } from '../../domain/models/vessel/vessel-type.entity';
import { IMO } from '../../domain/models/vessel/imo.value-object';

/**
 * VesselMapper
 * Maps between VesselDto (API layer) and Vessel entity (Domain layer)
 */
@Injectable({ providedIn: 'root' })
export class VesselMapper {
  /**
   * Convert a VesselRecordDto from the API to a Vessel domain entity
   * @param dto The DTO from the API
   * @returns A Vessel domain entity
   */
  toDomain(dto: VesselRecordDto): Vessel {
    if (!dto) {
      throw new Error('Cannot map null or undefined VesselRecordDto to Vessel entity');
    }

    const imo = new IMO(dto.imo || '');
    const vesselType = this.mapVesselTypeToDomain(dto.vesselTypeName || '');

    return new Vessel(
      imo,
      dto.name || '',
      dto.owner || '',
      vesselType
    );
  }

  /**
   * Convert a Vessel domain entity to a VesselRecordDto for the API
   * @param vessel The Vessel domain entity
   * @returns A VesselRecordDto for the API
   */
  toDto(vessel: Vessel): VesselRecordDto {
    if (!vessel) {
      throw new Error('Cannot map null or undefined Vessel entity to VesselRecordDto');
    }

    return {
      imo: vessel.imo.toString(),
      name: vessel.name,
      owner: vessel.owner,
      vesselTypeName: vessel.vesselType.name
    };
  }

  /**
   * Map a vessel type name to a VesselType domain entity
   * Note: This creates a minimal VesselType entity with name as ID
   * In a real scenario, you might need to fetch the full VesselType from a repository
   */
  private mapVesselTypeToDomain(vesselTypeName: string): VesselType {
    // Using name as ID since the DTO only provides the name
    // This is a simplified mapping - in production, you might need to fetch the full entity
    return new VesselType(
      vesselTypeName,
      vesselTypeName,
      '' // Empty description as it's not provided in the DTO
    );
  }

  /**
   * Map a VesselTypeDto to a VesselType domain entity
   * @param dto The VesselTypeDto from the API
   * @returns A VesselType domain entity
   */
  mapVesselTypeDtoToDomain(dto: VesselTypeDto): VesselType {
    if (!dto) {
      throw new Error('Cannot map null or undefined VesselTypeDto to VesselType entity');
    }

    return new VesselType(
      dto.name || '',
      dto.name || '',
      dto.description || '',
      dto.capacity,
      dto.maxBays,
      dto.maxRows,
      dto.maxTier
    );
  }

  /**
   * Map a VesselType domain entity to a VesselTypeDto
   * @param vesselType The VesselType domain entity
   * @returns A VesselTypeDto for the API
   */
  mapVesselTypeToDto(vesselType: VesselType): VesselTypeDto {
    if (!vesselType) {
      throw new Error('Cannot map null or undefined VesselType entity to VesselTypeDto');
    }

    return {
      name: vesselType.name,
      description: vesselType.description,
      capacity: vesselType.capacity,
      maxBays: vesselType.maxBays,
      maxRows: vesselType.maxRows,
      maxTier: vesselType.maxTier
    };
  }
}
