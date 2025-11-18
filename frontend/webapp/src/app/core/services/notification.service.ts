import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { NotificationDto } from '../../api/models/notification-dto';
import { apiNotificationSearchGet$Json, ApiNotificationSearchGet$Json$Params } from '../../api/fn/notification/api-notification-search-get-json';
import { ApiConfiguration } from '../../api/api-configuration';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private http = inject(HttpClient);
  private config = inject(ApiConfiguration);

  searchNotifications(params?: ApiNotificationSearchGet$Json$Params): Observable<NotificationDto[]> {
    return apiNotificationSearchGet$Json(this.http, this.config.rootUrl, params).pipe(
      map(response => response.body)
    );
  }
}

