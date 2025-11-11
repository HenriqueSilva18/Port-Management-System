import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiConfiguration } from '../../../api/api-configuration';
import { PortLayoutDto, Vector3Dto } from '../models/port-layout.interface';

/**
 * Port Layout Service
 * Fetches port layout configuration from the backend
 */
@Injectable({ providedIn: 'root' })
export class PortLayoutService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  /**
   * Fetches port layout configuration
   * Note: This endpoint needs to be implemented in the backend
   * For now, returns mock data for development
   */
  getPortLayout(): Observable<PortLayoutDto> {
    // TODO: Replace with actual API call when backend endpoint is ready
    // const url = `${this.config.rootUrl}/api/PortLayout`;
    // return this.http.get<PortLayoutDto>(url);

    // Mock data for development
    return of({
      docks: [
        {
          id: 'dock-1',
          name: 'Dock 1',
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0 },
          scale: { x: 50, y: 2, z: 20 },
          berthPosition: { x: 0, y: 1, z: 15 },
          location: 'South Berth 1',
          length: 100,
          depth: 20,
          maxDraft: 15,
          allowedVesselTypeNames: ['Container Ship', 'Bulk Carrier']
        },
        {
          id: 'dock-2',
          name: 'Dock 2',
          position: { x: 60, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0 },
          scale: { x: 50, y: 2, z: 20 },
          berthPosition: { x: 60, y: 1, z: 15 },
          location: 'South Berth 2',
          length: 100,
          depth: 20,
          maxDraft: 15,
          allowedVesselTypeNames: ['Container Ship']
        }
      ],
      storageAreas: [
        {
          id: 'yard-1',
          name: 'Yard A',
          position: { x: 0, y: 0, z: -40 },
          dimensions: { width: 40, height: 0.5, depth: 30 },
          type: 'container_yard',
          location: 'North Section',
          maximumCapacityTEUs: 500,
          currentOccupancyTEUs: 320,
          availableCapacityTEUs: 180,
          occupancyPercentage: 64.0,
          servedDockIds: ['dock-1', 'dock-2']
        }
      ],
      warehouses: [
        {
          id: 'warehouse-1',
          name: 'Warehouse A',
          position: { x: 60, y: 0, z: -40 },
          dimensions: { width: 30, height: 10, depth: 20 },
          location: 'East Section',
          maximumCapacityTEUs: 1000,
          currentOccupancyTEUs: 650,
          availableCapacityTEUs: 350,
          occupancyPercentage: 65.0,
          servedDockIds: ['dock-2']
        }
      ],
      defaultVesselPosition: { x: 100, y: 0, z: 100 }
    });
  }

  /**
   * Maps API coordinates to scene coordinates
   * This can be customized based on the coordinate system used by the backend
   */
  mapToSceneCoordinates(apiPosition: Vector3Dto): Vector3Dto {
    // For now, use a 1:1 mapping
    // This can be adjusted if the backend uses a different coordinate system
    return {
      x: apiPosition.x,
      y: apiPosition.y,
      z: apiPosition.z
    };
  }
}
