/* eslint-disable */
import { HttpClient, HttpContext, HttpResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { filter, map } from 'rxjs/operators';
import { StrictHttpResponse } from '../../strict-http-response';
import { RequestBuilder } from '../../request-builder';

import { PortLayout3DDto } from '../../models/port-layout-3-d-dto';

export interface ApiVisualizationPortLayout3DGet$Json$Params {
}

export function apiVisualizationPortLayout3DGet$Json(http: HttpClient, rootUrl: string, params?: ApiVisualizationPortLayout3DGet$Json$Params, context?: HttpContext): Observable<StrictHttpResponse<PortLayout3DDto>> {
  const rb = new RequestBuilder(rootUrl, apiVisualizationPortLayout3DGet$Json.PATH, 'get');
  if (params) {
  }

  return http.request(
    rb.build({ responseType: 'json', accept: 'text/json', context })
  ).pipe(
    filter((r: any): r is HttpResponse<any> => r instanceof HttpResponse),
    map((r: HttpResponse<any>) => {
      return r as StrictHttpResponse<PortLayout3DDto>;
    })
  );
}

apiVisualizationPortLayout3DGet$Json.PATH = '/api/Visualization/port-layout-3d';
