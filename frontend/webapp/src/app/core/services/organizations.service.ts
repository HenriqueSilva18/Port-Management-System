import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ApiConfiguration } from '../../api/api-configuration';

/**
 * Legacy organizations service for backward compatibility
 * Used by non-refactored features
 */
@Injectable({
  providedIn: 'root'
})
export class OrganizationsService {
  private http = inject(HttpClient);
  private config = inject(ApiConfiguration);

  // Stub - delegates to API functions
  getAllOrganizations() {
    return this.http.get<any[]>(`${this.config.rootUrl}/api/Organization`);
  }

  getOrganizationById(params: { id: string }) {
    return this.http.get<any>(`${this.config.rootUrl}/api/Organization/${params.id}`);
  }

  createOrganization(params: { body: any }) {
    return this.http.post<any>(`${this.config.rootUrl}/api/Organization`, params.body);
  }

  updateOrganization(params: { id: string; body: any }) {
    return this.http.put<any>(`${this.config.rootUrl}/api/Organization/${params.id}`, params.body);
  }

  deleteOrganization(id: string) {
    return this.http.delete<void>(`${this.config.rootUrl}/api/Organization/${id}`);
  }
}
