import { Injectable, Inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Vessel } from '@app/domain/models/vessel/vessel.entity';
import { IVesselRepository } from '@app/domain/repositories/vessel.repository.interface';
import { IMO } from '@app/domain/models/vessel/imo.value-object';
import { VesselType } from '@app/domain/models/vessel/vessel-type.entity';

/**
 * Input data for updating a vessel
 */
export interface UpdateVesselInput {
  imo: string;
  name: string;
  owner: string;
  vesselType: VesselType;
}

/**
 * UpdateVesselUseCase
 * Application layer use case for updating existing vessels
 * Validates input and orchestrates vessel update
 */
@Injectable({ providedIn: 'root' })
export class UpdateVesselUseCase {
  constructor(
    @Inject('IVesselRepository') private vesselRepository: IVesselRepository
  ) {}

  /**
   * Execute the use case to update an existing vessel
   * @param input The vessel data to update
   * @returns Observable of the updated Vessel entity
   * @throws Error if validation fails (IMO format validation or entity validation)
   */
  execute(input: UpdateVesselInput): Observable<Vessel> {
    // Validate and create IMO value object
    // This will throw an error if the IMO format is invalid
    const imo = new IMO(input.imo);

    // Create the vessel entity with updated data
    // The entity constructor will validate all business rules
    const vessel = new Vessel(
      imo,
      input.name,
      input.owner,
      input.vesselType
    );

    // Persist the updated vessel through the repository
    return this.vesselRepository.update(vessel);
  }
}
