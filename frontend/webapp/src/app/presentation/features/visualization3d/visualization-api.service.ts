import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { GetPortLayoutUseCase, PortLayout } from '@app/application/use-cases/visualization/get-port-layout.use-case';
import { Dock } from '@app/domain/models/dock/dock.entity';
import { StorageArea } from '@app/domain/models/storage/storage-area.entity';
import { PhysicalResource } from '@app/domain/models/resource/physical-resource.entity';

/**
 * VisualizationApiService
 * Service layer for 3D visualization features
 * Uses application layer use cases instead of direct API calls
 * 
 * This service provides a convenient facade for visualization components
 * to access port layout data through the application layer
 */
@Injectable({ providedIn: 'root' })
export class VisualizationApiService {
  private getPortLayoutUseCase = inject(GetPortLayoutUseCase);

  /**
   * Get complete port layout including docks, storage areas, and resources
   * @returns Observable of PortLayout with all visualization data
   */
  getPortLayout(): Observable<PortLayout> {
    return this.getPortLayoutUseCase.execute();
  }

  /**
   * Get port layout filtered by a specific area
   * @param areaId The area ID to filter resources by
   * @returns Observable of PortLayout with filtered data
   */
  getPortLayoutForArea(areaId: string): Observable<PortLayout> {
    return this.getPortLayoutUseCase.executeForArea(areaId);
  }

  /**
   * Get all docks in the port
   * @returns Observable of Dock array
   */
  getDocks(): Observable<Dock[]> {
    return new Observable(observer => {
      this.getPortLayoutUseCase.execute().subscribe({
        next: (layout) => {
          observer.next(layout.docks);
          observer.complete();
        },
        error: (err) => observer.error(err)
      });
    });
  }

  /**
   * Get all storage areas in the port
   * @returns Observable of StorageArea array
   */
  getStorageAreas(): Observable<StorageArea[]> {
    return new Observable(observer => {
      this.getPortLayoutUseCase.execute().subscribe({
        next: (layout) => {
          observer.next(layout.storageAreas);
          observer.complete();
        },
        error: (err) => observer.error(err)
      });
    });
  }

  /**
   * Get all physical resources (cranes, equipment, etc.)
   * @returns Observable of PhysicalResource array
   */
  getResources(): Observable<PhysicalResource[]> {
    return this.getPortLayoutUseCase.executeOperationalElements();
  }

  /**
   * Get operational elements (resources) for real-time updates
   * This is useful for updating dynamic elements without reloading the entire port structure
   * @returns Observable of PhysicalResource array
   */
  getOperationalElements(): Observable<PhysicalResource[]> {
    return this.getPortLayoutUseCase.executeOperationalElements();
  }

  /**
   * Get cranes only (filtered physical resources)
   * @returns Observable of PhysicalResource array containing only cranes
   */
  getCranes(): Observable<PhysicalResource[]> {
    return new Observable(observer => {
      this.getPortLayoutUseCase.executeOperationalElements().subscribe({
        next: (resources) => {
          const cranes = resources.filter(r => 
            r.type?.toLowerCase().includes('crane') || 
            r.type?.toLowerCase().includes('sts') ||
            r.type?.toLowerCase().includes('rtg') ||
            r.type?.toLowerCase().includes('gantry')
          );
          observer.next(cranes);
          observer.complete();
        },
        error: (err) => observer.error(err)
      });
    });
  }
}
