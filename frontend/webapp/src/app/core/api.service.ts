import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { VesselTypeDto } from '../api/models/vessel-type-dto';
import { UpdateVesselTypeDto } from '../api/models/update-vessel-type-dto';
import { ApiConfiguration } from '../api/api-configuration';

import {
  apiVesselTypeSearchGet$Json,
  ApiVesselTypeSearchGet$Json$Params
} from '../api/fn/vessel-type/api-vessel-type-search-get-json';
import {
  apiVesselTypePost$Json,
  ApiVesselTypePost$Json$Params
} from '../api/fn/vessel-type/api-vessel-type-post-json';
import {
  apiVesselTypeNamePut$Json,
  ApiVesselTypeNamePut$Json$Params
} from '../api/fn/vessel-type/api-vessel-type-name-put-json';
import {
  apiVesselTypeNameGet$Json,
  ApiVesselTypeNameGet$Json$Params
} from '../api/fn/vessel-type/api-vessel-type-name-get-json';


@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  searchVesselTypes(params: ApiVesselTypeSearchGet$Json$Params): Observable<VesselTypeDto[]> {
    return apiVesselTypeSearchGet$Json(this.http, this.config.rootUrl, params)
      .pipe(
        map(response => response.body)
      );
  }

  createVesselType(params: ApiVesselTypePost$Json$Params): Observable<VesselTypeDto> {
    return apiVesselTypePost$Json(this.http, this.config.rootUrl, params)
      .pipe(
        map(response => response.body)
      );
  }

  updateVesselType(params: ApiVesselTypeNamePut$Json$Params): Observable<VesselTypeDto> {
    return apiVesselTypeNamePut$Json(this.http, this.config.rootUrl, params)
      .pipe(
        map(response => response.body)
      );
  }

  getVesselTypeByName(params: ApiVesselTypeNameGet$Json$Params): Observable<VesselTypeDto> {
    return apiVesselTypeNameGet$Json(this.http, this.config.rootUrl, params)
      .pipe(
        map(response => response.body)
      );
  }
}
