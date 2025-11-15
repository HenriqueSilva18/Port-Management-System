import { Injectable, Inject } from '@angular/core';
import { Observable, forkJoin, throwError } from 'rxjs';
import { switchMap, map } from 'rxjs/operators';
import { Notification } from '@app/domain/models/notification/notification.entity';
import { INotificationRepository } from '@app/domain/repositories/notification.repository.interface';
import { IDockRepository } from '@app/domain/repositories/dock.repository.interface';
import { NotFoundError } from '@app/domain/errors/not-found.error';

/**
 * ApproveNotificationUseCase
 * Application layer use case for approving notifications
 * Orchestrates the approval process including validation and dock assignment
 */
@Injectable({ providedIn: 'root' })
export class ApproveNotificationUseCase {
  constructor(
    @Inject('INotificationRepository') private notificationRepository: INotificationRepository,
    @Inject('IDockRepository') private dockRepository: IDockRepository
  ) {}

  /**
   * Execute the use case to approve a notification
   * @param notificationId The ID of the notification to approve
   * @param dockId The ID of the dock to assign to the notification
   * @returns Observable of the approved Notification entity
   * @throws NotFoundError if notification or dock is not found
   * @throws Error if notification cannot be approved (handled by domain entity)
   */
  execute(notificationId: string, dockId: string): Observable<Notification> {
    // Fetch both notification and dock in parallel
    return forkJoin({
      notification: this.notificationRepository.findById(notificationId),
      dock: this.dockRepository.findById(dockId)
    }).pipe(
      switchMap(({ notification, dock }) => {
        // Validate that both entities exist
        if (!notification) {
          return throwError(() => new NotFoundError(`Notification with ID ${notificationId} not found`));
        }
        if (!dock) {
          return throwError(() => new NotFoundError(`Dock with ID ${dockId} not found`));
        }

        // Execute domain logic - the approve method will validate business rules
        // This will throw an error if the notification is not in Pending status
        notification.approve(dockId);

        // Persist the updated notification
        return this.notificationRepository.update(notification);
      })
    );
  }
}
