import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { INotificationRepository, NotificationFilters } from '@app/domain/repositories/notification.repository.interface';
import { Notification } from '@app/domain/models/notification/notification.entity';
import { NotificationStatus } from '@app/domain/models/notification/notification-status.value-object';
import { NotificationMapper } from '../../mappers/notification.mapper';
import { ApiConfiguration } from '../../../api/api-configuration';
import { apiNotificationGet$Json } from '../../../api/fn/notification/api-notification-get-json';
import { apiNotificationIdGet$Json } from '../../../api/fn/notification/api-notification-id-get-json';
import { apiNotificationPost$Json } from '../../../api/fn/notification/api-notification-post-json';
import { apiNotificationIdPut$Json } from '../../../api/fn/notification/api-notification-id-put-json';
import { HttpErrorMapper } from './error.mapper';

/**
 * NotificationRepositoryAdapter
 * HTTP adapter that implements INotificationRepository interface
 * Translates domain operations to HTTP API calls and maps DTOs to domain entities
 */
@Injectable({
  providedIn: 'root'
})
export class NotificationRepositoryAdapter implements INotificationRepository {
  constructor(
    private http: HttpClient,
    private config: ApiConfiguration,
    private mapper: NotificationMapper
  ) {}

  /**
   * Retrieve all notifications from the API with optional filters
   * Note: Filtering is done client-side as the API doesn't support query parameters
   */
  findAll(filters?: NotificationFilters): Observable<Notification[]> {
    return apiNotificationGet$Json(this.http, this.config.rootUrl).pipe(
      map(response => response.body || []),
      map(dtos => dtos.map(dto => this.mapper.toDomain(dto))),
      map(notifications => this.applyFilters(notifications, filters)),
      catchError((error: HttpErrorResponse) => 
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }

  /**
   * Find a notification by its unique identifier
   */
  findById(id: string): Observable<Notification | null> {
    return apiNotificationIdGet$Json(this.http, this.config.rootUrl, { id }).pipe(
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
   * Find all notifications with a specific status
   */
  findByStatus(status: NotificationStatus): Observable<Notification[]> {
    return this.findAll({ status });
  }

  /**
   * Create a new notification
   * @param notification The notification entity to create
   * @param additionalData Optional additional data (crewInfo, manifests, specialRequirements, etc.)
   */
  create(notification: Notification, additionalData?: any): Observable<Notification> {
    const dto = this.mapper.toDto(notification);
    
    // Merge additional data into the DTO
    const fullDto = {
      ...dto,
      ...additionalData
    };
    
    return apiNotificationPost$Json(this.http, this.config.rootUrl, {
      body: fullDto
    }).pipe(
      map(response => response.body!),
      map(dto => this.mapper.toDomain(dto)),
      catchError((error: HttpErrorResponse) => 
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }

  /**
   * Update an existing notification
   */
  update(notification: Notification): Observable<Notification> {
    const updateDto = this.mapper.toDto(notification);
    return apiNotificationIdPut$Json(this.http, this.config.rootUrl, {
      id: notification.id,
      body: updateDto
    }).pipe(
      map(response => response.body!),
      map(dto => this.mapper.toDomain(dto)),
      catchError((error: HttpErrorResponse) => 
        throwError(() => HttpErrorMapper.toDomainError(error))
      )
    );
  }

  /**
   * Apply client-side filters to notifications
   */
  private applyFilters(notifications: Notification[], filters?: NotificationFilters): Notification[] {
    if (!filters) {
      return notifications;
    }

    return notifications.filter(notification => {
      if (filters.status && notification.status !== filters.status) {
        return false;
      }
      if (filters.vesselIMO && notification.vesselIMO.toString() !== filters.vesselIMO) {
        return false;
      }
      if (filters.organizationId && notification.organizationId !== filters.organizationId) {
        return false;
      }
      if (filters.fromDate && notification.expectedArrival < filters.fromDate) {
        return false;
      }
      if (filters.toDate && notification.expectedArrival > filters.toDate) {
        return false;
      }
      return true;
    });
  }
}
