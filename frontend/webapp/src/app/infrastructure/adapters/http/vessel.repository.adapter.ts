import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { IVesselRepository } from '@app/domain/repositories/vessel.repository.interface';
import { Vessel } from '@app/domain/models/vessel/vessel.entity';
import { IMO } from '@app/domain/models/vessel/imo.value-object';
import { VesselMapper } from '../../mappers/vessel.mapper';
import { ApiConfiguration } from '../../../api/api-configuration';
import { apiVesselRecordGet$Json } from '../../../api/fn/vessel-record/api-vessel-record-get-json';
import { apiVesselRecordImoGet$Json } from '../../../api/fn/vessel-record/api-vessel-record-imo-get-json';
import { apiVesselRecordPost$Json } from '../../../api/fn/vessel-record/api-vessel-record-post-json';
import { apiVesselRecordImoPut } from '../../../api/fn/vessel-record/api-vessel-record-imo-put';
import { HttpErrorMapper } from './error.mapper';

/**
 * VesselRepositoryAdapter
 * HTTP adapter that implements IVesselRepository interface
 * Translates domain operations to HTTP API calls and maps DTOs to domain entities
 */
@Injectable({
  providedIn: 'root'
})
export class VesselRepositoryAdapter implements IVesselRepository {
  constructor(
    private http: HttpClient,
    private config: ApiConfiguration,
    private mapper: VesselMapper
  ) {}

  /**
   * Retrieve all vessels from the API
   */
  findAll(): Observable<Vessel[]> {
    return apiVesselRecordGet$Json(this.http, this.config.rootUrl).pipe(
      map(response => response.body || []),
      map(dtos => dtos.map(dto => this.mapper.toDomain(dto))),
      catchError((error: HttpErrorResponse) => 
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }

  /**
   * Find a vessel by its IMO number
   */
  findByIMO(imo: IMO): Observable<Vessel | null> {
    return apiVesselRecordImoGet$Json(this.http, this.config.rootUrl, {
      imo: imo.toString()
    }).pipe(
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
   * Create a new vessel
   */
  create(vessel: Vessel): Observable<Vessel> {
    const dto = this.mapper.toDto(vessel);
    return apiVesselRecordPost$Json(this.http, this.config.rootUrl, {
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
   * Update an existing vessel
   */
  update(vessel: Vessel): Observable<Vessel> {
    const dto = this.mapper.toDto(vessel);
    return apiVesselRecordImoPut(this.http, this.config.rootUrl, {
      imo: vessel.imo.toString(),
      body: dto
    }).pipe(
      map(() => vessel),
      catchError((error: HttpErrorResponse) => 
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }

  /**
   * Delete a vessel by IMO
   */
  delete(imo: IMO): Observable<void> {
    // Note: The API doesn't seem to have a delete endpoint for vessels
    // This would need to be implemented when the API supports it
    throw new Error('Delete operation not supported by the API');
  }
}
