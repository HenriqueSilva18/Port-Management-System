import { Injectable, Inject } from '@angular/core';
import { Observable } from 'rxjs';
import { IDockRepository } from '@app/domain/repositories/dock.repository.interface';

/**
 * Delete Dock Use Case
 * Handles the deletion of a dock from the system
 */
@Injectable({
  providedIn: 'root'
})
export class DeleteDockUseCase {
  constructor(
    @Inject('IDockRepository') private dockRepository: IDockRepository
  ) {}

  /**
   * Execute the delete dock use case
   * @param id The ID of the dock to delete
   * @returns Observable that completes when deletion is successful
   */
  execute(id: string): Observable<void> {
    return this.dockRepository.delete(id);
  }
}
