/**
 * Infrastructure adapter: Maps backend DTOs to domain models
 */
import { PhysicalResource } from '@app/domain/models/resource/physical-resource.entity';

export class ResourceMapper {
  /**
   * Maps backend PhysicalResourceDTO to domain PhysicalResource entity
   */
  static toDomain(dto: any): PhysicalResource {
    return new PhysicalResource(
      dto.code || '',
      dto.description || dto.name || '',
      dto.type || '',
      dto.status || '',
      dto.assignedArea
    );
  }

  /**
   * Maps array of backend DTOs to domain models
   */
  static toDomainList(dtos: any[]): PhysicalResource[] {
    return dtos.map(dto => ResourceMapper.toDomain(dto));
  }

  /**
   * Maps domain PhysicalResource to backend NewPhysicalResourceDTO for creation
   */
  static toNewDto(resource: PhysicalResource): any {
    return {
      code: resource.id,
      description: resource.name,
      type: resource.type,
      status: resource.status,
      assignedArea: resource.assignedArea
    };
  }

  /**
   * Maps domain PhysicalResource to backend UpdatePhysicalResourceDTO for updates
   */
  static toUpdateDto(resource: PhysicalResource): any {
    return {
      description: resource.name,
      type: resource.type,
      status: resource.status,
      assignedArea: resource.assignedArea
    };
  }
}

