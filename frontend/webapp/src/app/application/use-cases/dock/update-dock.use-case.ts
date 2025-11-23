import { Injectable, Inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Dock } from '@app/domain/models/dock/dock.entity';
import { IDockRepository } from '@app/domain/repositories/dock.repository.interface';
import { Coordinates } from '@app/domain/models/shared/coordinates.value-object';
import { Dimensions } from '@app/domain/models/shared/dimensions.value-object';
import { VesselType } from '@app/domain/models/vessel/vessel-type.entity';

/**
 * Input data for updating a dock
 */
export interface UpdateDockInput {
  id: string;
  name: string;
  location: string;
  coordinates: Coordinates;
  dimensions: Dimensions;
  allowedVesselTypes?: VesselType[];
}

/**
 * UpdateDockUseCase
 * Application layer use case for updating existing docks
 * Validates input and orchestrates dock update
 */
@Injectable({ providedIn: 'root' })
export class UpdateDockUseCase {
  constructor(
    @Inject('IDockRepository') private dockRepository: IDockRepository
  ) {}

  /**
   * Execute the use case to update an existing dock
   * @param input The dock data to update
   * @returns Observable of the updated Dock entity
   * @throws Error if validation fails (entity validation)
   */
  execute(input: UpdateDockInput): Observable<Dock> {
    // Create the dock entity with updated data
    // The entity constructor will validate all business rules
    const dock = new Dock(
      input.id,
      input.name,
      input.location,
      input.coordinates,
      input.dimensions,
      input.allowedVesselTypes || []
    );

    // Persist the updated dock through the repository
    return this.dockRepository.update(dock);
  }
}
