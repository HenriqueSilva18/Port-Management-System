import { Injectable, Inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Vessel } from '@app/domain/models/vessel/vessel.entity';
import { IVesselRepository } from '@app/domain/repositories/vessel.repository.interface';

/**
 * ListVesselsUseCase
 * Application layer use case for retrieving vessels
 * Orchestrates the retrieval of vessels from the repository
 */
@Injectable({ providedIn: 'root' })
export class ListVesselsUseCase {
  constructor(
    @Inject('IVesselRepository') private vesselRepository: IVesselRepository
  ) {}

  /**
   * Execute the use case to list all vessels
   * @returns Observable of an array of Vessel entities
   */
  execute(): Observable<Vessel[]> {
    return this.vesselRepository.findAll();
  }
}
