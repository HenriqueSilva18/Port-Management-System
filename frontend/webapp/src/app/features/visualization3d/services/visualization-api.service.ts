import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiConfiguration } from '../../../api/api-configuration';
import { apiVisualizationPortLayout3DGet$Json } from '../../../api/functions';
import { PortLayout3DDto } from '../../../api/models';

@Injectable({ providedIn: 'root' })
export class VisualizationApiService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  /**
   * Fetches the 3D port layout data from the backend
   */
  getPortLayout3D(): Observable<PortLayout3DDto> {
    return apiVisualizationPortLayout3DGet$Json(this.http, this.config.rootUrl).pipe(
      map(response => response.body)
    );
  }
}
