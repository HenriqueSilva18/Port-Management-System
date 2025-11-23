import { Injectable, Inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Dock } from '@app/domain/models/dock/dock.entity';
import { IDockRepository } from '@app/domain/repositories/dock.repository.interface';
import { Coordinates } from '@app/domain/models/shared/coordinates.value-object';
import { Dimensions } from '@app/domain/models/shared/dimensions.value-object';
import { VesselType } from '@app/domain/models/vessel/vessel-type.entity';

/**
 * Input data for creating a dock
 */
export interface CreateDockInput {
  name: string;
  location: string;
  coordinates: Coordinates;
  dimensions: Dimensions;
  allowedVesselTypes?: VesselType[];
}

/**
 * CreateDockUseCase
 * Application layer use case for creating new docks
 * Validates input and orchestrates dock creation
 */
@Injectable({ providedIn: 'root' })
export class CreateDockUseCase {
  constructor(
    @Inject('IDockRepository') private dockRepository: IDockRepository
  ) { }

  /**
   * Execute the use case to create a new dock
   * @param input The dock data to create
   * @returns Observable of the created Dock entity
   * @throws Error if validation fails (entity validation)
   */
  execute(input: CreateDockInput): Observable<Dock> {
    // Create the dock entity with validation
    // The entity constructor will validate all business rules
    // ID is empty string as backend will generate it
    const dock = new Dock(
      '', // Backend will generate the ID
      input.name,
      input.location,
      input.coordinates,
      input.dimensions,
      input.allowedVesselTypes || []
    );

    // Persist the dock through the repository
    return this.dockRepository.create(dock);
  }
}
