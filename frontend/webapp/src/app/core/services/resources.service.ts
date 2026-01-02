import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ApiConfiguration } from '../../api/api-configuration';

/**
 * Legacy resources service for backward compatibility
 * Used by non-refactored features
 */
@Injectable({
  providedIn: 'root'
})
export class ResourcesService {
  private http = inject(HttpClient);
  private config = inject(ApiConfiguration);

  searchPhysicalResources(params?: any) {
    if (!params) {
      return this.http.get<any[]>(`${this.config.rootUrl}/api/PhysicalResource`);
    }

    // Filter out undefined/null values
    const filteredParams: any = {};
    Object.keys(params).forEach(key => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
        filteredParams[key] = params[key];
      }
    });

    const queryString = Object.keys(filteredParams).length > 0
      ? `?${new URLSearchParams(filteredParams).toString()}`
      : '';

    return this.http.get<any[]>(`${this.config.rootUrl}/api/PhysicalResource${queryString}`);
  }

  createPhysicalResource(params: { body: any }) {
    return this.http.post<any>(`${this.config.rootUrl}/api/PhysicalResource`, params.body);
  }

  updatePhysicalResource(params: { code: string; body: any }) {
    return this.http.put<any>(`${this.config.rootUrl}/api/PhysicalResource/${params.code}`, params.body);
  }

  deletePhysicalResource(code: string) {
    return this.http.delete<void>(`${this.config.rootUrl}/api/PhysicalResource/${code}`);
  }
}
