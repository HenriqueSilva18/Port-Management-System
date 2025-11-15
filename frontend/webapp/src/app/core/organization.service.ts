import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { OrganizationDto } from '../api/models/organization-dto';
import { apiOrganizationGet$Json } from '../api/fn/organization/api-organization-get-json';
import { HttpClient } from '@angular/common/http';
import { ApiConfiguration } from '../api/api-configuration';

/**
 * Legacy organization service for backward compatibility
 * Used by components that haven't been refactored yet
 */
@Injectable({
  providedIn: 'root'
})
export class OrganizationService {
  private http = inject(HttpClient);
  private config = inject(ApiConfiguration);

  getAll(): Observable<OrganizationDto[]> {
    return apiOrganizationGet$Json(this.http, this.config.rootUrl).pipe(
      map(response => response.body || [])
    );
  }
}
