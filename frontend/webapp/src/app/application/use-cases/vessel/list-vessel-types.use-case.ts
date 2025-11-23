import { Injectable, Inject } from '@angular/core';
import { Observable } from 'rxjs';
import { VesselType } from '@app/domain/models/vessel/vessel-type.entity';
import { IVesselTypeRepository, VesselTypeFilters } from '@app/domain/repositories/vessel-type.repository.interface';

/**
 * ListVesselTypesUseCase
 * Application layer use case for retrieving vessel types
 * Orchestrates the retrieval of vessel types with optional filtering
 */
@Injectable({ providedIn: 'root' })
export class ListVesselTypesUseCase {
  constructor(
    @Inject('IVesselTypeRepository') private vesselTypeRepository: IVesselTypeRepository
  ) {}

  /**
   * Execute the use case to list vessel types with optional filters
   * @param filters Optional filters for name and description
   * @returns Observable of an array of VesselType entities
   */
  execute(filters?: VesselTypeFilters): Observable<VesselType[]> {
    return this.vesselTypeRepository.search(filters);
  }
}
