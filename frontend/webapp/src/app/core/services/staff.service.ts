import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ApiConfiguration } from '../../api/api-configuration';

/**
 * Legacy staff service for backward compatibility
 * Used by non-refactored features
 */
@Injectable({
  providedIn: 'root'
})
export class StaffService {
  private http = inject(HttpClient);
  private config = inject(ApiConfiguration);

  getStaffMembers(params?: any) {
    if (!params) {
      return this.http.get<any[]>(`${this.config.rootUrl}/api/StaffMember`);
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

    return this.http.get<any[]>(`${this.config.rootUrl}/api/StaffMember${queryString}`);
  }

  getStaffMemberByNumber(params: { mecanographicNumber: string }) {
    return this.http.get<any>(`${this.config.rootUrl}/api/StaffMember/${params.mecanographicNumber}`);
  }

  createStaffMember(params: { body: any }) {
    return this.http.post<any>(`${this.config.rootUrl}/api/StaffMember`, params.body);
  }

  updateStaffMember(params: { mecanographicNumber: string; body: any }) {
    return this.http.put<any>(`${this.config.rootUrl}/api/StaffMember/${params.mecanographicNumber}`, params.body);
  }

  deleteStaffMember(mecanographicNumber: string) {
    return this.http.delete<void>(`${this.config.rootUrl}/api/StaffMember/${mecanographicNumber}`);
  }
}
