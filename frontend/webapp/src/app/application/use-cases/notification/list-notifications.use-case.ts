import { Injectable, Inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Notification } from '@app/domain/models/notification/notification.entity';
import { INotificationRepository, NotificationFilters } from '@app/domain/repositories/notification.repository.interface';

/**
 * ListNotificationsUseCase
 * Application layer use case for retrieving notifications
 * Orchestrates the retrieval of notifications from the repository
 */
@Injectable({ providedIn: 'root' })
export class ListNotificationsUseCase {
  constructor(
    @Inject('INotificationRepository') private notificationRepository: INotificationRepository
  ) {}

  /**
   * Execute the use case to list notifications
   * @param filters Optional filters to apply to the notification query
   * @returns Observable of an array of Notification entities
   */
  execute(filters?: NotificationFilters): Observable<Notification[]> {
    return this.notificationRepository.findAll(filters);
  }
}
