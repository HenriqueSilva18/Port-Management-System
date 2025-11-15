import { Injectable } from '@angular/core';
import { OrganizationDto } from '../../api/models/organization-dto';
import { RepresentativeDto } from '../../api/models/representative-dto';
import { Organization } from '../../domain/models/organization/organization.entity';

/**
 * OrganizationMapper
 * Maps between OrganizationDto (API layer) and Organization entity (Domain layer)
 */
@Injectable({ providedIn: 'root' })
export class OrganizationMapper {
  /**
   * Convert an OrganizationDto from the API to an Organization domain entity
   * @param dto The DTO from the API
   * @returns An Organization domain entity
   */
  toDomain(dto: OrganizationDto): Organization {
    if (!dto) {
      throw new Error('Cannot map null or undefined OrganizationDto to Organization entity');
    }

    // Extract representative IDs from the representatives array
    const representativeIds = (dto.representatives || [])
      .map(rep => rep.citizenId)
      .filter((id): id is string => id !== null && id !== undefined);

    return new Organization(
      dto.id || '',
      dto.legalName || dto.alternativeName || '',
      representativeIds
    );
  }

  /**
   * Convert an Organization domain entity to an OrganizationDto for the API
   * @param organization The Organization domain entity
   * @returns An OrganizationDto for the API
   */
  toDto(organization: Organization): OrganizationDto {
    if (!organization) {
      throw new Error('Cannot map null or undefined Organization entity to OrganizationDto');
    }

    // Convert representative IDs to RepresentativeDto objects
    // Note: This creates minimal representative objects with only the citizenId
    // In a real scenario, you might need to fetch full representative data
    const representatives: RepresentativeDto[] = organization.representatives.map(id => ({
      citizenId: id,
      name: null,
      email: null,
      phone: null,
      nationality: null
    }));

    return {
      id: organization.id,
      legalName: organization.name,
      alternativeName: null,
      taxNumber: null,
      street: null,
      city: null,
      postalCode: null,
      country: null,
      representatives: representatives
    };
  }
}
