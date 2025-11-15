import { Injectable, Inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Notification } from '@app/domain/models/notification/notification.entity';
import { INotificationRepository } from '@app/domain/repositories/notification.repository.interface';
import { IMO } from '@app/domain/models/vessel/imo.value-object';
import { CargoType } from '@app/domain/models/notification/cargo-type.value-object';
import { NotificationStatus } from '@app/domain/models/notification/notification-status.value-object';

/**
 * Input data for creating a notification
 */
export interface CreateNotificationInput {
  vesselIMO: string;
  organizationId?: string;
  expectedArrival: string | Date;
  expectedDeparture: string | Date;
  cargoType: CargoType;
  cargoVolume: number;
  specialRequirements?: string;
  crewInfo?: any;
  manifests?: any[];
  representativeCitizenId?: string;
}

/**
 * CreateNotificationUseCase
 * Application layer use case for creating new notifications
 * Validates input and orchestrates notification creation
 */
@Injectable({ providedIn: 'root' })
export class CreateNotificationUseCase {
  constructor(
    @Inject('INotificationRepository') private notificationRepository: INotificationRepository
  ) {}

  /**
   * Execute the use case to create a new notification
   * @param input The notification data to create
   * @returns Observable of the created Notification entity
   * @throws Error if validation fails (handled by Notification entity constructor)
   */
  execute(input: CreateNotificationInput): Observable<Notification> {
    // Validate and create IMO value object
    const imo = new IMO(input.vesselIMO);

    // Convert dates if they're strings
    const expectedArrival = typeof input.expectedArrival === 'string' 
      ? new Date(input.expectedArrival) 
      : input.expectedArrival;
    const expectedDeparture = typeof input.expectedDeparture === 'string' 
      ? new Date(input.expectedDeparture) 
      : input.expectedDeparture;

    // Generate a temporary ID (in a real system, this might come from the backend)
    const tempId = this.generateTemporaryId();

    // Use organizationId from input or a placeholder
    const organizationId = input.organizationId || input.representativeCitizenId || 'ORG-PLACEHOLDER';

    // Create the notification entity with validation
    // The entity constructor will validate all business rules
    const notification = new Notification(
      tempId,
      imo,
      organizationId,
      expectedArrival,
      expectedDeparture,
      input.cargoType,
      input.cargoVolume,
      NotificationStatus.Pending // New notifications always start as Pending
    );

    // Persist the notification through the repository
    // The repository adapter will handle mapping to the full DTO with crewInfo, manifests, etc.
    return this.notificationRepository.create(notification, {
      specialRequirements: input.specialRequirements,
      crewInfo: input.crewInfo,
      manifests: input.manifests,
      representativeCitizenId: input.representativeCitizenId
    });
  }

  /**
   * Generate a temporary ID for the notification
   * In a real system, the backend would generate the actual ID
   */
  private generateTemporaryId(): string {
    return `NOTIF-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}
