import { Injectable, Inject } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { Notification } from '@app/domain/models/notification/notification.entity';
import { INotificationRepository } from '@app/domain/repositories/notification.repository.interface';
import { NotFoundError } from '@app/domain/errors/not-found.error';

/**
 * RejectNotificationUseCase
 * Application layer use case for rejecting notifications
 * Orchestrates the rejection process including validation
 */
@Injectable({ providedIn: 'root' })
export class RejectNotificationUseCase {
	constructor(
		@Inject('INotificationRepository') private notificationRepository: INotificationRepository
	) { }

	/**
	 * Execute the use case to reject a notification
	 * @param notificationId The ID of the notification to reject
	 * @param reason The reason for rejecting the notification
	 * @param officerId Optional officer ID who is rejecting the notification
	 * @returns Observable of the rejected Notification entity
	 * @throws NotFoundError if notification is not found
	 * @throws Error if notification cannot be rejected (handled by API)
	 */
	execute(notificationId: string, reason: string, officerId?: string): Observable<Notification> {
		// Validate that the reason is not empty
		if (!reason || reason.trim().length === 0) {
			return throwError(() => new Error('Rejection reason cannot be empty'));
		}

		// Call the repository reject method which uses the correct API endpoint
		// The API will handle validation of notification status and business rules
		return this.notificationRepository.reject(notificationId, reason, officerId);
	}
}
