import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiConfiguration } from '../../../api/api-configuration';
import { PhysicalResourceDto } from '../../../api/models/physical-resource-dto';
import { apiPhysicalResourceGet$Json } from '../../../api/fn/physical-resource/api-physical-resource-get-json';

/**
 * Physical Resources Service
 * Fetches physical resource data from the backend
 */
@Injectable({ providedIn: 'root' })
export class PhysicalResourcesService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  /**
   * Fetches all physical resources
   */
  getResources(params?: {
    code?: string;
    description?: string;
    type?: string;
    status?: string;
  }): Observable<PhysicalResourceDto[]> {
    return apiPhysicalResourceGet$Json(this.http, this.config.rootUrl, params)
      .pipe(map(response => response.body || []));
  }

  /**
   * Filters resources to only include those with assigned areas
   * This is used to display only resources that have a location in the 3D scene
   */
  getResourcesWithAssignedAreas(): Observable<PhysicalResourceDto[]> {
    return this.getResources().pipe(
      map(resources => resources.filter(resource => 
        resource.assignedArea !== null && 
        resource.assignedArea !== undefined &&
        resource.assignedArea.trim() !== ''
      ))
    );
  }

  /**
   * Filters resources by type (e.g., 'crane', 'forklift')
   */
  getResourcesByType(type: string): Observable<PhysicalResourceDto[]> {
    return this.getResources({ type });
  }

  /**
   * Gets only crane resources with assigned areas
   */
  getCranesWithAssignedAreas(): Observable<PhysicalResourceDto[]> {
    return this.getResources().pipe(
      map(resources => resources.filter(resource => 
        resource.type?.toLowerCase().includes('crane') &&
        resource.assignedArea !== null && 
        resource.assignedArea !== undefined &&
        resource.assignedArea.trim() !== ''
      ))
    );
  }
}
