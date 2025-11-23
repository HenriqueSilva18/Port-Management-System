import { Injectable, Inject } from '@angular/core';
import { Observable } from 'rxjs';
import { VesselType } from '@app/domain/models/vessel/vessel-type.entity';
import { IVesselTypeRepository } from '@app/domain/repositories/vessel-type.repository.interface';

/**
 * GetVesselTypeByNameUseCase
 * Application layer use case for retrieving a vessel type by name
 * Orchestrates the retrieval of a specific vessel type
 */
@Injectable({ providedIn: 'root' })
export class GetVesselTypeByNameUseCase {
  constructor(
    @Inject('IVesselTypeRepository') private vesselTypeRepository: IVesselTypeRepository
  ) {}

  /**
   * Execute the use case to get a vessel type by name
   * @param name The name of the vessel type to retrieve
   * @returns Observable of the VesselType entity if found, null otherwise
   */
  execute(name: string): Observable<VesselType | null> {
    return this.vesselTypeRepository.findByName(name);
  }
}
