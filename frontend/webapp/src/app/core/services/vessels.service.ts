import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ApiConfiguration } from '../../api/api-configuration';

/**
 * Legacy vessels service for backward compatibility
 * Used by non-refactored features
 */
@Injectable({
  providedIn: 'root'
})
export class VesselsService {
  private http = inject(HttpClient);
  private config = inject(ApiConfiguration);

  getVesselRecords() {
    return this.http.get<any[]>(`${this.config.rootUrl}/api/VesselRecord`);
  }

  getVesselRecordByImo(imo: string) {
    return this.http.get<any>(`${this.config.rootUrl}/api/VesselRecord/${imo}`);
  }

  searchVesselRecordsByImo(imo: string) {
    return this.http.get<any[]>(`${this.config.rootUrl}/api/VesselRecord?imo=${imo}`);
  }

  searchVesselRecordsByName(name: string) {
    return this.http.get<any[]>(`${this.config.rootUrl}/api/VesselRecord?name=${name}`);
  }

  searchVesselRecordsByOperator(operator: string) {
    return this.http.get<any[]>(`${this.config.rootUrl}/api/VesselRecord?operator=${operator}`);
  }

  createVesselRecord(body: any) {
    return this.http.post<any>(`${this.config.rootUrl}/api/VesselRecord`, body);
  }

  updateVesselRecord(imo: string, body: any) {
    return this.http.put<any>(`${this.config.rootUrl}/api/VesselRecord/${imo}`, body);
  }

  deleteVesselRecord(imo: string) {
    return this.http.delete<void>(`${this.config.rootUrl}/api/VesselRecord/${imo}`);
  }
}
