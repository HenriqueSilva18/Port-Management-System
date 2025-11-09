import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiConfiguration } from '../../api/api-configuration';

import { DockDto } from '../../api/models/dock-dto';
import { DockInputDto } from '../../api/models/dock-input-dto';
import {
  apiDockSearchGet$Json,
  ApiDockSearchGet$Json$Params
} from '../../api/fn/dock/api-dock-search-get-json';
import {
  apiDockPost$Json,
  ApiDockPost$Json$Params
} from '../../api/fn/dock/api-dock-post-json';

import {
  apiDockIdPut,
  ApiDockIdPut$Params
} from '../../api/fn/dock/api-dock-id-put';

import {
  apiDockIdGet$Json,
  ApiDockIdGet$Json$Params
} from '../../api/fn/dock/api-dock-id-get-json';
import {
  apiDockGet$Json,
  ApiDockGet$Json$Params
} from '../../api/fn/dock/api-dock-get-json';

@Injectable({ providedIn: 'root' })
export class DocksService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  /**
   * Gets all Docks.
   * Corresponds to: GET: api/Dock
   */
  getDocks(params?: ApiDockGet$Json$Params): Observable<DockDto[]> {
    return apiDockGet$Json(this.http, this.config.rootUrl, params)
      .pipe(
        map((response: any) => response.body)
      );
  }

  /**
   * Searches for Docks based on query parameters.
   * Corresponds to: GET: api/Dock/search
   */
  searchDocks(params: ApiDockSearchGet$Json$Params): Observable<DockDto[]> {
    return apiDockSearchGet$Json(this.http, this.config.rootUrl, params)
      .pipe(
        map((response: any) => response.body)
      );
  }

  /**
   * Gets a specific Dock by its ID.
   * Corresponds to: GET: api/Dock/{id}
   */
  getDockById(params: ApiDockIdGet$Json$Params): Observable<DockDto> {
    return apiDockIdGet$Json(this.http, this.config.rootUrl, params)
      .pipe(
        map((response: any) => response.body)
      );
  }

  /**
   * Creates a new Dock.
   * Corresponds to: POST: api/Dock
   */
  createDock(params: ApiDockPost$Json$Params): Observable<DockDto> {
    return apiDockPost$Json(this.http, this.config.rootUrl, params)
      .pipe(
        map((response: any) => response.body)
      );
  }

  /**
   * Updates an existing Dock.
   * Corresponds to: PUT: api/Dock/{id}
   */
  updateDock(params: ApiDockIdPut$Params): Observable<void> {
    return apiDockIdPut(this.http, this.config.rootUrl, params)
      .pipe(
        map((response: any) => response.body)
      );
  }
}
