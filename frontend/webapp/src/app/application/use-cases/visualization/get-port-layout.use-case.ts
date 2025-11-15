import { Injectable, Inject } from '@angular/core';
import { Observable, forkJoin } from 'rxjs';
import { map } from 'rxjs/operators';
import { IDockRepository } from '@app/domain/repositories/dock.repository.interface';
import { IStorageRepository } from '@app/domain/repositories/storage.repository.interface';
import { IResourceRepository } from '@app/domain/repositories/resource.repository.interface';
import { Dock } from '@app/domain/models/dock/dock.entity';
import { StorageArea } from '@app/domain/models/storage/storage-area.entity';
import { PhysicalResource } from '@app/domain/models/resource/physical-resource.entity';

/**
 * PortLayout interface
 * Aggregates all data needed for 3D port visualization
 */
export interface PortLayout {
  docks: Dock[];
  storageAreas: StorageArea[];
  resources: PhysicalResource[];
}

/**
 * GetPortLayoutUseCase
 * Application layer use case for retrieving complete port layout data
 * Orchestrates data retrieval from multiple repositories for 3D visualization
 */
@Injectable({ providedIn: 'root' })
export class GetPortLayoutUseCase {
  constructor(
    @Inject('IDockRepository') private dockRepository: IDockRepository,
    @Inject('IStorageRepository') private storageRepository: IStorageRepository,
    @Inject('IResourceRepository') private resourceRepository: IResourceRepository
  ) {}

  /**
   * Execute the use case to retrieve complete port layout
   * Fetches all docks, storage areas, and resources in parallel
   * @returns Observable of PortLayout containing all visualization data
   */
  execute(): Observable<PortLayout> {
    return forkJoin({
      docks: this.dockRepository.findAll(),
      storageAreas: this.storageRepository.findAll(),
      resources: this.resourceRepository.findAll()
    }).pipe(
      map(({ docks, storageAreas, resources }) => ({
        docks,
        storageAreas,
        resources
      }))
    );
  }

  /**
   * Execute the use case to retrieve port layout for a specific area
   * @param areaId The area ID to filter resources by
   * @returns Observable of PortLayout containing filtered visualization data
   */
  executeForArea(areaId: string): Observable<PortLayout> {
    return forkJoin({
      docks: this.dockRepository.findAll(),
      storageAreas: this.storageRepository.findAll(),
      resources: this.resourceRepository.findByAssignedArea(areaId)
    }).pipe(
      map(({ docks, storageAreas, resources }) => ({
        docks,
        storageAreas,
        resources
      }))
    );
  }

  /**
   * Execute the use case to retrieve operational elements (resources only)
   * Useful for updating dynamic elements without reloading static port structure
   * @returns Observable of PhysicalResource array
   */
  executeOperationalElements(): Observable<PhysicalResource[]> {
    return this.resourceRepository.findAll();
  }
}
