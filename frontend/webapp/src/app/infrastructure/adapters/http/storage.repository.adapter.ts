import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { IStorageRepository } from '@app/domain/repositories/storage.repository.interface';
import { StorageArea } from '@app/domain/models/storage/storage-area.entity';
import { StorageMapper } from '../../mappers/storage.mapper';
import { ApiConfiguration } from '../../../api/api-configuration';
import { apiStorageAreaGet } from '../../../api/fn/storage-area/api-storage-area-get';
import { apiStorageAreaIdGet } from '../../../api/fn/storage-area/api-storage-area-id-get';
import { apiStorageAreaPost } from '../../../api/fn/storage-area/api-storage-area-post';
import { apiStorageAreaIdPut } from '../../../api/fn/storage-area/api-storage-area-id-put';
import { apiStorageAreaIdDelete } from '../../../api/fn/storage-area/api-storage-area-id-delete';
import { HttpErrorMapper } from './error.mapper';

/**
 * StorageRepositoryAdapter
 * HTTP adapter that implements IStorageRepository interface
 * Translates domain operations to HTTP API calls and maps DTOs to domain entities
 * Note: The API returns void for most operations, so we need to handle this appropriately
 */
@Injectable({
  providedIn: 'root'
})
export class StorageRepositoryAdapter implements IStorageRepository {
  constructor(
    private http: HttpClient,
    private config: ApiConfiguration,
    private mapper: StorageMapper
  ) {}

  /**
   * Retrieve all storage areas from the API
   * Note: API returns void, so this is a placeholder implementation
   */
  findAll(): Observable<StorageArea[]> {
    // The API doesn't return data, so we return an empty array
    // This should be updated when the API is fixed
    return apiStorageAreaGet(this.http, this.config.rootUrl).pipe(
      map(() => []),
      catchError((error: HttpErrorResponse) => 
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }

  /**
   * Find a storage area by its unique identifier
   * Note: API returns void, so this is a placeholder implementation
   */
  findById(id: string): Observable<StorageArea | null> {
    // The API doesn't return data, so we return null
    // This should be updated when the API is fixed
    return apiStorageAreaIdGet(this.http, this.config.rootUrl, { id }).pipe(
      map(() => null),
      catchError((error: HttpErrorResponse) => {
        if (error.status === 404) {
          return of(null);
        }
        return throwError(() => HttpErrorMapper.toDomainError(error));
      })
    );
  }

  /**
   * Find storage areas that serve a specific dock
   * Note: This is a client-side filter since the API doesn't support this query
   */
  findByServedDock(dockId: string): Observable<StorageArea[]> {
    return this.findAll().pipe(
      map(storageAreas => 
        storageAreas.filter(area => 
          area.servesDock(dockId)
        )
      )
    );
  }

  /**
   * Find storage areas with available capacity
   * Note: This is a client-side filter since the API doesn't support this query
   */
  findWithAvailableCapacity(minimumCapacity?: number): Observable<StorageArea[]> {
    return this.findAll().pipe(
      map(storageAreas => 
        storageAreas.filter(area => {
          const available = area.capacity - area.occupancy;
          return minimumCapacity ? available >= minimumCapacity : available > 0;
        })
      )
    );
  }

  /**
   * Create a new storage area
   * Note: API returns void, so we return the input entity
   */
  create(storageArea: StorageArea): Observable<StorageArea> {
    const dto = this.mapper.toDto(storageArea);
    return apiStorageAreaPost(this.http, this.config.rootUrl, {
      body: dto
    }).pipe(
      map(() => storageArea),
      catchError((error: HttpErrorResponse) => 
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }

  /**
   * Update an existing storage area
   * Note: API returns void, so we return the input entity
   */
  update(storageArea: StorageArea): Observable<StorageArea> {
    const dto = this.mapper.toDto(storageArea);
    return apiStorageAreaIdPut(this.http, this.config.rootUrl, {
      id: storageArea.id,
      body: dto
    }).pipe(
      map(() => storageArea),
      catchError((error: HttpErrorResponse) => 
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }

  /**
   * Delete a storage area by ID
   */
  delete(id: string): Observable<void> {
    return apiStorageAreaIdDelete(this.http, this.config.rootUrl, { id }).pipe(
      map(() => undefined),
      catchError((error: HttpErrorResponse) => 
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }
}
