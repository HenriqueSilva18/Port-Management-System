import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiConfiguration } from '../../api/api-configuration';

import { VesselTypeDto } from '../../api/models/vessel-type-dto';
import { UpdateVesselTypeDto } from '../../api/models/update-vessel-type-dto';
import {
  apiVesselTypeSearchGet$Json,
  ApiVesselTypeSearchGet$Json$Params
} from '../../api/fn/vessel-type/api-vessel-type-search-get-json';
import {
  apiVesselTypePost$Json,
  ApiVesselTypePost$Json$Params
} from '../../api/fn/vessel-type/api-vessel-type-post-json';
import {
  apiVesselTypeNamePut$Json,
  ApiVesselTypeNamePut$Json$Params
} from '../../api/fn/vessel-type/api-vessel-type-name-put-json';
import {
  apiVesselTypeNameGet$Json,
  ApiVesselTypeNameGet$Json$Params
} from '../../api/fn/vessel-type/api-vessel-type-name-get-json';

@Injectable({ providedIn: 'root' })
export class VesselTypesService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  /**
   * Searches for Vessel Types based on query parameters.
   * Corresponds to: GET: api/VesselType/search
   */
  searchVesselTypes(params: ApiVesselTypeSearchGet$Json$Params): Observable<VesselTypeDto[]> {
    return apiVesselTypeSearchGet$Json(this.http, this.config.rootUrl, params)
      .pipe(
        map((response: any) => response.body)
      );
  }

  /**
   * Creates a new Vessel Type.
   * Corresponds to: POST: api/VesselType
   */
  createVesselType(params: ApiVesselTypePost$Json$Params): Observable<VesselTypeDto> {
    return apiVesselTypePost$Json(this.http, this.config.rootUrl, params)
      .pipe(
        map((response: any) => response.body)
      );
  }

  /**
   * Updates an existing Vessel Type.
   * Corresponds to: PUT: api/VesselType/{name}
   */
  updateVesselType(params: ApiVesselTypeNamePut$Json$Params): Observable<VesselTypeDto> {
    return apiVesselTypeNamePut$Json(this.http, this.config.rootUrl, params)
      .pipe(
        map((response: any) => response.body)
      );
  }

  /**
   * Gets a specific Vessel Type by its name.
   * Corresponds to: GET: api/VesselType/{name}
   */
  getVesselTypeByName(params: ApiVesselTypeNameGet$Json$Params): Observable<VesselTypeDto> {
    return apiVesselTypeNameGet$Json(this.http, this.config.rootUrl, params)
      .pipe(
        map((response: any) => response.body)
      );
  }
}
