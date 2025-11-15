import { Injectable, Inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Dock } from '@app/domain/models/dock/dock.entity';
import { IDockRepository } from '@app/domain/repositories/dock.repository.interface';

/**
 * GetDockByIdUseCase
 * Application layer use case for retrieving a single dock by ID
 * Orchestrates the retrieval of a specific dock from the repository
 */
@Injectable({ providedIn: 'root' })
export class GetDockByIdUseCase {
  constructor(
    @Inject('IDockRepository') private dockRepository: IDockRepository
  ) {}

  /**
   * Execute the use case to get a dock by its ID
   * @param id The dock ID to retrieve
   * @returns Observable of the Dock entity if found, null otherwise
   */
  execute(id: string): Observable<Dock | null> {
    return this.dockRepository.findById(id);
  }
}
