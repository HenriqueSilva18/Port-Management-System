import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { IResourceRepository } from '@app/domain/repositories/resource.repository.interface';
import { PhysicalResource } from '@app/domain/models/resource/physical-resource.entity';
import { ResourceMapper } from '../../mappers/resource.mapper';
import { ApiConfiguration } from '../../../api/api-configuration';
import { apiPhysicalResourceGet$Json } from '../../../api/fn/physical-resource/api-physical-resource-get-json';
import { apiPhysicalResourcePost$Json } from '../../../api/fn/physical-resource/api-physical-resource-post-json';
import { apiPhysicalResourceCodePut$Json } from '../../../api/fn/physical-resource/api-physical-resource-code-put-json';
import { HttpErrorMapper } from './error.mapper';

/**
 * ResourceRepositoryAdapter
 * HTTP adapter that implements IResourceRepository interface
 * Translates domain operations to HTTP API calls and maps DTOs to domain entities
 */
@Injectable({
  providedIn: 'root'
})
export class ResourceRepositoryAdapter implements IResourceRepository {
  constructor(
    private http: HttpClient,
    private config: ApiConfiguration
  ) {}

  /**
   * Retrieve all physical resources from the API
   */
  findAll(): Observable<PhysicalResource[]> {
    return apiPhysicalResourceGet$Json(this.http, this.config.rootUrl).pipe(
      map(response => ResourceMapper.toDomainList(response.body || [])),
      catchError((error: HttpErrorResponse) =>
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }

  /**
   * Find a physical resource by its unique identifier (code)
   */
  findById(id: string): Observable<PhysicalResource | null> {
    return apiPhysicalResourceGet$Json(this.http, this.config.rootUrl, {
      code: id
    }).pipe(
      map(response => {
        const dtos = response.body || [];
        return dtos.length > 0 ? ResourceMapper.toDomain(dtos[0]) : null;
      }),
      catchError((error: HttpErrorResponse) => {
        if (error.status === 404) {
          return of(null);
        }
        return throwError(() => HttpErrorMapper.toDomainError(error));
      })
    );
  }

  /**
   * Find all physical resources of a specific type
   */
  findByType(type: string): Observable<PhysicalResource[]> {
    return apiPhysicalResourceGet$Json(this.http, this.config.rootUrl, {
      type
    }).pipe(
      map(response => ResourceMapper.toDomainList(response.body || [])),
      catchError((error: HttpErrorResponse) =>
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }

  /**
   * Find all physical resources assigned to a specific area
   * Note: This is a client-side filter since the API doesn't support this query directly
   */
  findByAssignedArea(areaId: string): Observable<PhysicalResource[]> {
    return this.findAll().pipe(
      map(resources =>
        resources.filter(resource =>
          resource.assignedArea === areaId
        )
      )
    );
  }

  /**
   * Find all physical resources with a specific status
   */
  findByStatus(status: string): Observable<PhysicalResource[]> {
    return apiPhysicalResourceGet$Json(this.http, this.config.rootUrl, {
      status
    }).pipe(
      map(response => ResourceMapper.toDomainList(response.body || [])),
      catchError((error: HttpErrorResponse) =>
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }

  /**
   * Create a new physical resource
   */
  create(resource: PhysicalResource): Observable<PhysicalResource> {
    const dto = ResourceMapper.toNewDto(resource);
    return apiPhysicalResourcePost$Json(this.http, this.config.rootUrl, {
      body: dto
    }).pipe(
      map(response => ResourceMapper.toDomain(response.body!)),
      catchError((error: HttpErrorResponse) =>
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }

  /**
   * Update an existing physical resource
   */
  update(resource: PhysicalResource): Observable<PhysicalResource> {
    const dto = ResourceMapper.toUpdateDto(resource);
    return apiPhysicalResourceCodePut$Json(this.http, this.config.rootUrl, {
      code: resource.id,
      body: dto
    }).pipe(
      map(response => ResourceMapper.toDomain(response.body!)),
      catchError((error: HttpErrorResponse) =>
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }

  /**
   * Delete a physical resource by ID
   */
  delete(id: string): Observable<void> {
    // Note: The API doesn't seem to have a delete endpoint for physical resources
    // This would need to be implemented when the API supports it
    throw new Error('Delete operation not supported by the API');
  }
}
