import { Observable } from 'rxjs';
import { Notification } from '../models/notification/notification.entity';
import { NotificationStatus } from '../models/notification/notification-status.value-object';

/**
 * Optional filters for querying notifications
 */
export interface NotificationFilters {
	status?: NotificationStatus;
	vesselIMO?: string;
	organizationId?: string;
	representativeId?: string;
	fromDate?: Date;
	toDate?: Date;
}

/**
 * INotificationRepository Interface
 * Defines the contract for notification data access operations
 * This is a port in the hexagonal architecture that will be implemented by infrastructure adapters
 */
export interface INotificationRepository {
	/**
	 * Retrieve all notifications from the repository with optional filters
	 * @param filters Optional filters to apply to the query
	 * @returns Observable of an array of Notification entities
	 */
	findAll(filters?: NotificationFilters): Observable<Notification[]>;

	/**
	 * Find a notification by its unique identifier
	 * @param id The notification ID to search for
	 * @returns Observable of the Notification entity if found, null otherwise
	 */
	findById(id: string): Observable<Notification | null>;

	/**
	 * Find all notifications with a specific status
	 * @param status The NotificationStatus to filter by
	 * @returns Observable of an array of Notification entities
	 */
	findByStatus(status: NotificationStatus): Observable<Notification[]>;

	/**
	 * Create a new notification in the repository
	 * @param notification The Notification entity to create
	 * @param additionalData Optional additional data (crewInfo, manifests, etc.) for the API
	 * @returns Observable of the created Notification entity
	 */
	create(notification: Notification, additionalData?: any): Observable<Notification>;

	/**
	 * Update an existing notification in the repository
	 * @param notification The Notification entity with updated data
	 * @returns Observable of the updated Notification entity
	 */
	update(notification: Notification): Observable<Notification>;

	/**
	 * Approve a notification by assigning it to a dock
	 * @param notificationId The ID of the notification to approve
	 * @param dockId The ID of the dock to assign
	 * @param officerId Optional officer ID who approved the notification
	 * @returns Observable of the approved Notification entity
	 */
	approve(notificationId: string, dockId: string, officerId?: string): Observable<Notification>;

	/**
	 * Reject a notification with a reason
	 * @param notificationId The ID of the notification to reject
	 * @param reason The reason for rejection
	 * @param officerId Optional officer ID who rejected the notification
	 * @returns Observable of the rejected Notification entity
	 */
	reject(notificationId: string, reason: string, officerId?: string): Observable<Notification>;
}
