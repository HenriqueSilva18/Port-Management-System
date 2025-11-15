import { Injectable, Inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Dock } from '@app/domain/models/dock/dock.entity';
import { IDockRepository } from '@app/domain/repositories/dock.repository.interface';

/**
 * ListDocksUseCase
 * Application layer use case for retrieving docks
 * Orchestrates the retrieval of docks from the repository
 */
@Injectable({ providedIn: 'root' })
export class ListDocksUseCase {
  constructor(
    @Inject('IDockRepository') private dockRepository: IDockRepository
  ) {}

  /**
   * Execute the use case to list all docks
   * @returns Observable of an array of Dock entities
   */
  execute(): Observable<Dock[]> {
    return this.dockRepository.findAll();
  }
}
