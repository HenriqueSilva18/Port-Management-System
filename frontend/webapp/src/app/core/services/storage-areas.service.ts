import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ApiConfiguration } from '../../api/api-configuration';

/**
 * Legacy storage areas service for backward compatibility
 * Used by non-refactored features
 */
@Injectable({
  providedIn: 'root'
})
export class StorageAreasService {
  private http = inject(HttpClient);
  private config = inject(ApiConfiguration);

  getAllStorageAreas() {
    return this.http.get<any[]>(`${this.config.rootUrl}/api/StorageArea`);
  }

  getStorageAreaById(params: { id: string }) {
    return this.http.get<any>(`${this.config.rootUrl}/api/StorageArea/${params.id}`);
  }

  createStorageArea(params: { body: any }) {
    return this.http.post<any>(`${this.config.rootUrl}/api/StorageArea`, params.body);
  }

  updateStorageArea(params: { id: string; body: any }) {
    return this.http.put<any>(`${this.config.rootUrl}/api/StorageArea/${params.id}`, params.body);
  }

  deleteStorageArea(id: string) {
    return this.http.delete<void>(`${this.config.rootUrl}/api/StorageArea/${id}`);
  }
}
