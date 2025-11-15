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
  ) {}

  /**
   * Execute the use case to reject a notification
   * @param notificationId The ID of the notification to reject
   * @param reason The reason for rejecting the notification
   * @returns Observable of the rejected Notification entity
   * @throws NotFoundError if notification is not found
   * @throws Error if notification cannot be rejected (handled by domain entity)
   */
  execute(notificationId: string, reason: string): Observable<Notification> {
    // Fetch the notification
    return this.notificationRepository.findById(notificationId).pipe(
      switchMap(notification => {
        // Validate that the notification exists
        if (!notification) {
          return throwError(() => new NotFoundError(`Notification with ID ${notificationId} not found`));
        }

        // Execute domain logic - the reject method will validate business rules
        // This will throw an error if the notification is not in Pending status
        // or if the reason is empty
        notification.reject(reason);

        // Persist the updated notification
        return this.notificationRepository.update(notification);
      })
    );
  }
}
