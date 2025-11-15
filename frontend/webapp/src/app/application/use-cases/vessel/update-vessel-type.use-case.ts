import { Injectable, Inject } from '@angular/core';
import { Observable } from 'rxjs';
import { VesselType } from '@app/domain/models/vessel/vessel-type.entity';
import { IVesselTypeRepository } from '@app/domain/repositories/vessel-type.repository.interface';

/**
 * Input data for updating a vessel type
 */
export interface UpdateVesselTypeInput {
  name: string;
  description?: string;
  capacity?: number;
  maxBays?: number;
  maxRows?: number;
  maxTier?: number;
}

/**
 * UpdateVesselTypeUseCase
 * Application layer use case for updating existing vessel types
 * Validates input and orchestrates vessel type update
 */
@Injectable({ providedIn: 'root' })
export class UpdateVesselTypeUseCase {
  constructor(
    @Inject('IVesselTypeRepository') private vesselTypeRepository: IVesselTypeRepository
  ) {}

  /**
   * Execute the use case to update an existing vessel type
   * @param input The vessel type data to update
   * @returns Observable of the updated VesselType entity
   * @throws Error if validation fails
   */
  execute(input: UpdateVesselTypeInput): Observable<VesselType> {
    // Create a partial vessel type entity with updated data
    const vesselTypeUpdate: Partial<VesselType> = {
      description: input.description,
      capacity: input.capacity,
      maxBays: input.maxBays,
      maxRows: input.maxRows,
      maxTier: input.maxTier
    };

    // Persist the updated vessel type through the repository
    return this.vesselTypeRepository.update(input.name, vesselTypeUpdate);
  }
}
