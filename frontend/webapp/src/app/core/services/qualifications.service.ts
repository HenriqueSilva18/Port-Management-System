import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ApiConfiguration } from '../../api/api-configuration';

/**
 * Legacy qualifications service for backward compatibility
 * Used by non-refactored features
 */
@Injectable({
  providedIn: 'root'
})
export class QualificationsService {
  private http = inject(HttpClient);
  private config = inject(ApiConfiguration);

  getQualifications(params?: any) {
    if (!params) {
      return this.http.get<any[]>(`${this.config.rootUrl}/api/Qualification`);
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

    return this.http.get<any[]>(`${this.config.rootUrl}/api/Qualification${queryString}`);
  }

  createQualification(params: { body: any }) {
    return this.http.post<any>(`${this.config.rootUrl}/api/Qualification`, params.body);
  }

  updateQualification(params: { code: string; body: any }) {
    return this.http.put<any>(`${this.config.rootUrl}/api/Qualification/${params.code}`, params.body);
  }

  deleteQualification(code: string) {
    return this.http.delete<void>(`${this.config.rootUrl}/api/Qualification/${code}`);
  }
}
