import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { IDockRepository } from '@app/domain/repositories/dock.repository.interface';
import { Dock } from '@app/domain/models/dock/dock.entity';
import { DockMapper } from '../../mappers/dock.mapper';
import { ApiConfiguration } from '../../../api/api-configuration';
import { apiDockGet$Json } from '../../../api/fn/dock/api-dock-get-json';
import { apiDockIdGet$Json } from '../../../api/fn/dock/api-dock-id-get-json';
import { apiDockPost$Json } from '../../../api/fn/dock/api-dock-post-json';
import { apiDockIdPut } from '../../../api/fn/dock/api-dock-id-put';
import { apiDockIdDelete } from '../../../api/fn/dock/api-dock-id-delete';
import { HttpErrorMapper } from './error.mapper';

/**
 * DockRepositoryAdapter
 * HTTP adapter that implements IDockRepository interface
 * Translates domain operations to HTTP API calls and maps DTOs to domain entities
 */
@Injectable({
  providedIn: 'root'
})
export class DockRepositoryAdapter implements IDockRepository {
  constructor(
    private http: HttpClient,
    private config: ApiConfiguration,
    private mapper: DockMapper
  ) {}

  /**
   * Retrieve all docks from the API
   */
  findAll(): Observable<Dock[]> {
    return apiDockGet$Json(this.http, this.config.rootUrl).pipe(
      map(response => response.body || []),
      map(dtos => dtos.map(dto => this.mapper.toDomain(dto))),
      catchError((error: HttpErrorResponse) => 
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }

  /**
   * Find a dock by its unique identifier
   */
  findById(id: string): Observable<Dock | null> {
    return apiDockIdGet$Json(this.http, this.config.rootUrl, { id }).pipe(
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
   * Create a new dock
   */
  create(dock: Dock): Observable<Dock> {
    const dto = this.mapper.toDto(dock);
    return apiDockPost$Json(this.http, this.config.rootUrl, {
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
   * Update an existing dock
   */
  update(dock: Dock): Observable<Dock> {
    const dto = this.mapper.toDto(dock);
    return apiDockIdPut(this.http, this.config.rootUrl, {
      id: dock.id,
      body: dto
    }).pipe(
      map(() => dock),
      catchError((error: HttpErrorResponse) => 
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }

  /**
   * Delete a dock by ID
   */
  delete(id: string): Observable<void> {
    return apiDockIdDelete(this.http, this.config.rootUrl, { id }).pipe(
      map(() => undefined),
      catchError((error: HttpErrorResponse) => 
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }
}
