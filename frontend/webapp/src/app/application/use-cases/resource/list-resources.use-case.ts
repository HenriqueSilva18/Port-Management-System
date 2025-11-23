import { Injectable, Inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PhysicalResource } from '@app/domain/models/resource/physical-resource.entity';
import { IResourceRepository } from '@app/domain/repositories/resource.repository.interface';

/**
 * ListResourcesUseCase
 * Application layer use case for retrieving physical resources
 * Orchestrates the retrieval of resources from the repository
 */
@Injectable({ providedIn: 'root' })
export class ListResourcesUseCase {
  constructor(
    @Inject('IResourceRepository') private resourceRepository: IResourceRepository
  ) {}

  /**
   * Execute the use case to list all resources
   * @returns Observable of an array of PhysicalResource entities
   */
  execute(): Observable<PhysicalResource[]> {
    return this.resourceRepository.findAll();
  }

  /**
   * Execute the use case to list resources by type
   * @param type The resource type to filter by
   * @returns Observable of an array of PhysicalResource entities
   */
  executeByType(type: string): Observable<PhysicalResource[]> {
    return this.resourceRepository.findByType(type);
  }

  /**
   * Execute the use case to list resources by assigned area
   * @param areaId The area ID to filter by
   * @returns Observable of an array of PhysicalResource entities
   */
  executeByAssignedArea(areaId: string): Observable<PhysicalResource[]> {
    return this.resourceRepository.findByAssignedArea(areaId);
  }

  /**
   * Execute the use case to list resources by status
   * @param status The resource status to filter by
   * @returns Observable of an array of PhysicalResource entities
   */
  executeByStatus(status: string): Observable<PhysicalResource[]> {
    return this.resourceRepository.findByStatus(status);
  }
}
