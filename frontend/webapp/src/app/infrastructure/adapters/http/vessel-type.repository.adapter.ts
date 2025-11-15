import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { IVesselTypeRepository, VesselTypeFilters } from '@app/domain/repositories/vessel-type.repository.interface';
import { VesselType } from '@app/domain/models/vessel/vessel-type.entity';
import { VesselMapper } from '../../mappers/vessel.mapper';
import { ApiConfiguration } from '../../../api/api-configuration';
import { VesselTypeDto } from '../../../api/models/vessel-type-dto';
import { UpdateVesselTypeDto } from '../../../api/models/update-vessel-type-dto';
import { HttpErrorMapper } from './error.mapper';
import {
  apiVesselTypeSearchGet$Json,
  ApiVesselTypeSearchGet$Json$Params
} from '../../../api/fn/vessel-type/api-vessel-type-search-get-json';
import {
  apiVesselTypePost$Json,
  ApiVesselTypePost$Json$Params
} from '../../../api/fn/vessel-type/api-vessel-type-post-json';
import {
  apiVesselTypeNamePut$Json,
  ApiVesselTypeNamePut$Json$Params
} from '../../../api/fn/vessel-type/api-vessel-type-name-put-json';
import {
  apiVesselTypeNameGet$Json,
  ApiVesselTypeNameGet$Json$Params
} from '../../../api/fn/vessel-type/api-vessel-type-name-get-json';

/**
 * VesselTypeRepositoryAdapter
 * Infrastructure adapter that implements IVesselTypeRepository
 * Uses HTTP to communicate with the backend API
 */
@Injectable({ providedIn: 'root' })
export class VesselTypeRepositoryAdapter implements IVesselTypeRepository {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);
  private readonly mapper = inject(VesselMapper);

  /**
   * Search for vessel types with optional filters
   */
  search(filters?: VesselTypeFilters): Observable<VesselType[]> {
    const params: ApiVesselTypeSearchGet$Json$Params = {
      nameFilter: filters?.nameFilter,
      descriptionFilter: filters?.descriptionFilter
    };

    return apiVesselTypeSearchGet$Json(this.http, this.config.rootUrl, params).pipe(
      map(response => response.body || []),
      map(dtos => dtos.map(dto => this.mapper.mapVesselTypeDtoToDomain(dto))),
      catchError((error: HttpErrorResponse) => 
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }

  /**
   * Find a vessel type by its name
   */
  findByName(name: string): Observable<VesselType | null> {
    const params: ApiVesselTypeNameGet$Json$Params = { name };

    return apiVesselTypeNameGet$Json(this.http, this.config.rootUrl, params).pipe(
      map(response => response.body),
      map(dto => dto ? this.mapper.mapVesselTypeDtoToDomain(dto) : null),
      catchError((error: HttpErrorResponse) => {
        if (error.status === 404) {
          return of(null);
        }
        return throwError(() => HttpErrorMapper.toDomainError(error));
      })
    );
  }

  /**
   * Create a new vessel type
   */
  create(vesselType: VesselType): Observable<VesselType> {
    const dto: VesselTypeDto = this.mapper.mapVesselTypeToDto(vesselType);
    const params: ApiVesselTypePost$Json$Params = { body: dto };

    return apiVesselTypePost$Json(this.http, this.config.rootUrl, params).pipe(
      map(response => response.body),
      map(dto => this.mapper.mapVesselTypeDtoToDomain(dto!)),
      catchError((error: HttpErrorResponse) => 
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }

  /**
   * Update an existing vessel type
   */
  update(name: string, vesselType: Partial<VesselType>): Observable<VesselType> {
    const dto: UpdateVesselTypeDto = {
      description: vesselType.description,
      capacity: vesselType.capacity,
      maxBays: vesselType.maxBays,
      maxRows: vesselType.maxRows,
      maxTier: vesselType.maxTier
    };
    const params: ApiVesselTypeNamePut$Json$Params = { name, body: dto };

    return apiVesselTypeNamePut$Json(this.http, this.config.rootUrl, params).pipe(
      map(response => response.body),
      map(dto => this.mapper.mapVesselTypeDtoToDomain(dto!)),
      catchError((error: HttpErrorResponse) => 
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }
}
