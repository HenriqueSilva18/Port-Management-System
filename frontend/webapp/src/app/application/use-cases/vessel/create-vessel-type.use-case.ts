import { Injectable, Inject } from '@angular/core';
import { Observable } from 'rxjs';
import { VesselType } from '@app/domain/models/vessel/vessel-type.entity';
import { IVesselTypeRepository } from '@app/domain/repositories/vessel-type.repository.interface';

/**
 * Input data for creating a vessel type
 */
export interface CreateVesselTypeInput {
  name: string;
  description: string;
  capacity: number;
  maxBays: number;
  maxRows: number;
  maxTier: number;
}

/**
 * CreateVesselTypeUseCase
 * Application layer use case for creating new vessel types
 * Validates input and orchestrates vessel type creation
 */
@Injectable({ providedIn: 'root' })
export class CreateVesselTypeUseCase {
  constructor(
    @Inject('IVesselTypeRepository') private vesselTypeRepository: IVesselTypeRepository
  ) {}

  /**
   * Execute the use case to create a new vessel type
   * @param input The vessel type data to create
   * @returns Observable of the created VesselType entity
   * @throws Error if validation fails
   */
  execute(input: CreateVesselTypeInput): Observable<VesselType> {
    // Create the vessel type entity with validation
    // The entity constructor will validate all business rules
    const vesselType = new VesselType(
      input.name, // Using name as ID
      input.name,
      input.description,
      input.capacity,
      input.maxBays,
      input.maxRows,
      input.maxTier
    );

    // Persist the vessel type through the repository
    return this.vesselTypeRepository.create(vesselType);
  }
}
