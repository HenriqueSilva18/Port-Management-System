import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiConfiguration } from '../../api/api-configuration';
import { NotificationDto } from '../../api/models/notification-dto';

import {
  apiNotificationPost$Json,
  ApiNotificationPost$Json$Params
} from '../../api/fn/notification/api-notification-post-json';
import {
  apiNotificationSearchGet$Json,
  ApiNotificationSearchGet$Json$Params
} from '../../api/fn/notification/api-notification-search-get-json';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  /**
   * Creates a new Visit Notification.
   * Corresponds to: POST: api/Notification
   */
  addNotification(params: ApiNotificationPost$Json$Params): Observable<NotificationDto> {
    return apiNotificationPost$Json(this.http, this.config.rootUrl, params)
      .pipe(
        map((response: any) => response.body)
      );
  }

  /**
   * Searches for Visit Notifications based on criteria.
   * Corresponds to: GET: api/Notification/search
   */
  searchNotifications(params: ApiNotificationSearchGet$Json$Params): Observable<NotificationDto[]> {
    return apiNotificationSearchGet$Json(this.http, this.config.rootUrl, params)
      .pipe(
        map((response: any) => response.body)
      );
  }

}
