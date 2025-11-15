import { Injectable, Inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Vessel } from '@app/domain/models/vessel/vessel.entity';
import { IVesselRepository } from '@app/domain/repositories/vessel.repository.interface';
import { IMO } from '@app/domain/models/vessel/imo.value-object';
import { VesselType } from '@app/domain/models/vessel/vessel-type.entity';

/**
 * Input data for creating a vessel
 */
export interface CreateVesselInput {
  imo: string;
  name: string;
  owner: string;
  vesselType: VesselType;
}

/**
 * CreateVesselUseCase
 * Application layer use case for creating new vessels
 * Validates input and orchestrates vessel creation
 */
@Injectable({ providedIn: 'root' })
export class CreateVesselUseCase {
  constructor(
    @Inject('IVesselRepository') private vesselRepository: IVesselRepository
  ) {}

  /**
   * Execute the use case to create a new vessel
   * @param input The vessel data to create
   * @returns Observable of the created Vessel entity
   * @throws Error if validation fails (IMO format validation or entity validation)
   */
  execute(input: CreateVesselInput): Observable<Vessel> {
    // Validate and create IMO value object
    // This will throw an error if the IMO format is invalid
    const imo = new IMO(input.imo);

    // Create the vessel entity with validation
    // The entity constructor will validate all business rules
    const vessel = new Vessel(
      imo,
      input.name,
      input.owner,
      input.vesselType
    );

    // Persist the vessel through the repository
    return this.vesselRepository.create(vessel);
  }
}
