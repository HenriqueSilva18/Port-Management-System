import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { IOrganizationRepository } from '@app/domain/repositories/organization.repository.interface';
import { Organization } from '@app/domain/models/organization/organization.entity';
import { OrganizationMapper } from '../../mappers/organization.mapper';
import { ApiConfiguration } from '../../../api/api-configuration';
import { apiOrganizationGet$Json } from '../../../api/fn/organization/api-organization-get-json';
import { apiOrganizationIdGet$Json } from '../../../api/fn/organization/api-organization-id-get-json';
import { apiOrganizationPost$Json } from '../../../api/fn/organization/api-organization-post-json';
import { apiOrganizationIdPut } from '../../../api/fn/organization/api-organization-id-put';
import { HttpErrorMapper } from './error.mapper';

/**
 * OrganizationRepositoryAdapter
 * HTTP adapter that implements IOrganizationRepository interface
 * Translates domain operations to HTTP API calls and maps DTOs to domain entities
 */
@Injectable({
  providedIn: 'root'
})
export class OrganizationRepositoryAdapter implements IOrganizationRepository {
  constructor(
    private http: HttpClient,
    private config: ApiConfiguration,
    private mapper: OrganizationMapper
  ) {}

  /**
   * Retrieve all organizations from the API
   */
  findAll(): Observable<Organization[]> {
    return apiOrganizationGet$Json(this.http, this.config.rootUrl).pipe(
      map(response => response.body || []),
      map(dtos => dtos.map(dto => this.mapper.toDomain(dto))),
      catchError((error: HttpErrorResponse) => 
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }

  /**
   * Find an organization by its unique identifier
   */
  findById(id: string): Observable<Organization | null> {
    return apiOrganizationIdGet$Json(this.http, this.config.rootUrl, { id }).pipe(
      map(response => response.body),
      map(dto => dto ? this.mapper.toDomain(dto) : null),
      catchError((error: HttpErrorResponse) => {
        if (error.status === 404) {
          return of(null);
        }
        return throwError(() => HttpErrorMapper.toDomainError(error));
      })
    );
  }

  /**
   * Create a new organization
   */
  create(organization: Organization): Observable<Organization> {
    const dto = this.mapper.toDto(organization);
    return apiOrganizationPost$Json(this.http, this.config.rootUrl, {
      body: dto
    }).pipe(
      map(response => response.body!),
      map(dto => this.mapper.toDomain(dto)),
      catchError((error: HttpErrorResponse) => 
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }

  /**
   * Update an existing organization
   */
  update(organization: Organization): Observable<Organization> {
    const dto = this.mapper.toDto(organization);
    return apiOrganizationIdPut(this.http, this.config.rootUrl, {
      id: organization.id,
      body: dto
    }).pipe(
      map(() => organization),
      catchError((error: HttpErrorResponse) => 
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }

  /**
   * Delete an organization by ID
   */
  delete(id: string): Observable<void> {
    // Note: The API doesn't seem to have a delete endpoint for organizations
    // This would need to be implemented when the API supports it
    throw new Error('Delete operation not supported by the API');
  }
}
