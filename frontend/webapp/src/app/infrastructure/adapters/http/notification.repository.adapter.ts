import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { INotificationRepository, NotificationFilters } from '@app/domain/repositories/notification.repository.interface';
import { Notification } from '@app/domain/models/notification/notification.entity';
import { NotificationStatus } from '@app/domain/models/notification/notification-status.value-object';
import { NotificationMapper } from '../../mappers/notification.mapper';
import { ApiConfiguration } from '../../../api/api-configuration';
import { NotificationDto } from '../../../api/models/notification-dto';
import { apiNotificationGet$Json } from '../../../api/fn/notification/api-notification-get-json';
import { apiNotificationIdGet$Json } from '../../../api/fn/notification/api-notification-id-get-json';
import { apiNotificationPost$Json } from '../../../api/fn/notification/api-notification-post-json';
import { apiNotificationIdPut$Json } from '../../../api/fn/notification/api-notification-id-put-json';
import { apiNotificationIdApprovePatch$Json } from '../../../api/fn/notification/api-notification-id-approve-patch-json';
import { apiNotificationIdRejectPatch$Json } from '../../../api/fn/notification/api-notification-id-reject-patch-json';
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
	) { }

	/**
	 * Retrieve all notifications from the API with optional filters
	 * Note: Filtering is done client-side as the API doesn't support query parameters
	 */
	findAll(filters?: NotificationFilters): Observable<Notification[]> {
		// Build query parameters from filters
		let params = new HttpParams();
		if (filters?.status) {
			params = params.set('status', filters.status);
		}
		if (filters?.vesselIMO) {
			params = params.set('vesselIMO', filters.vesselIMO);
		}
		if (filters?.organizationId) {
			params = params.set('organizationId', filters.organizationId);
		}
		if (filters?.representativeId) {
			params = params.set('representativeId', filters.representativeId);
		}
		if (filters?.fromDate) {
			params = params.set('startDate', filters.fromDate.toISOString());
		}
		if (filters?.toDate) {
			params = params.set('endDate', filters.toDate.toISOString());
		}

		console.log('[REPO] Finding notifications with params:', params.toString());

		return this.http.get<NotificationDto[]>(`${this.config.rootUrl}/api/Notification`, { params }).pipe(
			map(dtos => dtos.map(dto => this.mapper.toDomain(dto))),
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

		// Merge additional data into the DTO, removing undefined values from dto
		const cleanDto = Object.fromEntries(
			Object.entries(dto).filter(([_, v]) => v !== undefined)
		);

		const fullDto = {
			...cleanDto,
			...additionalData
		};

		console.log('=== Repository Create ===');
		console.log('Base DTO:', dto);
		console.log('Additional Data:', additionalData);
		console.log('Full DTO being sent:', fullDto);

		return apiNotificationPost$Json(this.http, this.config.rootUrl, {
			body: fullDto
		}).pipe(
			map(response => response.body!),
			map(dto => this.mapper.toDomain(dto)),
			catchError((error: HttpErrorResponse) => {
				console.error('=== Repository Error ===');
				console.error('HTTP Error:', error);
				console.error('Status:', error.status);
				console.error('Error body:', error.error);
				if (Array.isArray(error.error)) {
					console.error('Error array:', error.error);
					error.error.forEach((err, index) => {
						console.error(`Error [${index}]:`, err);
					});
				}
				return throwError(() => HttpErrorMapper.toDomainError(error));
			})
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
	 * Approve a notification by assigning it to a dock
	 * @param notificationId The ID of the notification to approve
	 * @param dockId The ID of the dock to assign
	 * @param officerId Optional officer ID who approved the notification
	 * @returns Observable of the approved Notification entity
	 */
	approve(notificationId: string, dockId: string, officerId?: string): Observable<Notification> {
		const requestBody: any = {
			assignedDockId: dockId,
			// Backend requires officerId - use provided value or default
			officerId: (officerId && officerId.trim().length > 0) ? officerId : 'SYSTEM'
		};

		console.log('=== Repository Approve ===');
		console.log('Notification ID:', notificationId);
		console.log('Request Body:', requestBody);

		return apiNotificationIdApprovePatch$Json(this.http, this.config.rootUrl, {
			id: notificationId,
			body: requestBody
		}).pipe(
			map(response => response.body!),
			map(dto => this.mapper.toDomain(dto)),
			catchError((error: HttpErrorResponse) => {
				console.error('=== Approve Error ===');
				console.error('HTTP Error:', error);
				console.error('Status:', error.status);
				console.error('Error body:', error.error);
				if (Array.isArray(error.error)) {
					console.error('Error array:', error.error);
					error.error.forEach((err, index) => {
						console.error(`Error [${index}]:`, err);
					});
				}
				return throwError(() => HttpErrorMapper.toDomainError(error));
			})
		);
	}

	/**
	 * Reject a notification with a reason
	 * @param notificationId The ID of the notification to reject
	 * @param reason The reason for rejection
	 * @param officerId Optional officer ID who rejected the notification
	 * @returns Observable of the rejected Notification entity
	 */
	reject(notificationId: string, reason: string, officerId?: string): Observable<Notification> {
		const requestBody: any = {
			reason: reason,
			// Backend requires officerId - use provided value or default
			officerId: (officerId && officerId.trim().length > 0) ? officerId : 'SYSTEM'
		};

		console.log('=== Repository Reject ===');
		console.log('Notification ID:', notificationId);
		console.log('Request Body:', requestBody);

		return apiNotificationIdRejectPatch$Json(this.http, this.config.rootUrl, {
			id: notificationId,
			body: requestBody
		}).pipe(
			map(response => response.body!),
			map(dto => this.mapper.toDomain(dto)),
			catchError((error: HttpErrorResponse) => {
				console.error('=== Reject Error ===');
				console.error('HTTP Error:', error);
				console.error('Status:', error.status);
				console.error('Error body:', error.error);
				if (Array.isArray(error.error)) {
					console.error('Error array:', error.error);
					error.error.forEach((err, index) => {
						console.error(`Error [${index}]:`, err);
					});
				}
				return throwError(() => HttpErrorMapper.toDomainError(error));
			})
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
