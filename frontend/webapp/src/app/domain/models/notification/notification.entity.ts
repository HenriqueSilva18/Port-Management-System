import { IMO } from '../vessel/imo.value-object';
import { CargoType } from './cargo-type.value-object';
import { NotificationStatus } from './notification-status.value-object';

/**
 * Notification Entity
 * Represents a port arrival notification in the system
 * Contains business logic for notification approval and rejection
 */
export class Notification {
	constructor(
		public readonly id: string,
		public readonly vesselIMO: IMO,
		public readonly organizationId: string,
		public readonly expectedArrival: Date,
		public readonly expectedDeparture: Date,
		public readonly cargoType: CargoType,
		public readonly cargoVolume: number,
		public status: NotificationStatus,
		public assignedDock?: string,
		public rejectionReason?: string
	) {
		// Validation
		if (!id || id.trim().length === 0) {
			throw new Error('Notification ID cannot be empty');
		}
		if (!vesselIMO) {
			throw new Error('Vessel IMO cannot be null or undefined');
		}
		if (!organizationId || organizationId.trim().length === 0) {
			throw new Error('Organization ID cannot be empty');
		}
		if (!expectedArrival) {
			throw new Error('Expected arrival date cannot be null or undefined');
		}
		if (!expectedDeparture) {
			throw new Error('Expected departure date cannot be null or undefined');
		}
		if (expectedDeparture <= expectedArrival) {
			throw new Error('Expected departure must be after expected arrival');
		}
		if (cargoType === null || cargoType === undefined) {
			throw new Error('Cargo type cannot be null or undefined');
		}
		if (cargoVolume <= 0) {
			throw new Error('Cargo volume must be greater than zero');
		}
		if (status === null || status === undefined) {
			throw new Error('Notification status cannot be null or undefined');
		}
	}

	/**
	 * Business logic method to approve a notification
	 * @param dockId The ID of the dock to assign to this notification
	 * @throws Error if the notification is not in Submitted status
	 */
	approve(dockId: string): void {
		if (this.status !== NotificationStatus.Submitted) {
			throw new Error('Only submitted notifications can be approved');
		}
		if (!dockId || dockId.trim().length === 0) {
			throw new Error('Dock ID cannot be empty when approving a notification');
		}

		this.status = NotificationStatus.Approved;
		this.assignedDock = dockId;
		this.rejectionReason = undefined; // Clear any previous rejection reason
	}

	/**
	 * Business logic method to reject a notification
	 * @param reason The reason for rejecting the notification
	 * @throws Error if the notification is not in Submitted status
	 */
	reject(reason: string): void {
		if (this.status !== NotificationStatus.Submitted) {
			throw new Error('Only submitted notifications can be rejected');
		}
		if (!reason || reason.trim().length === 0) {
			throw new Error('Rejection reason cannot be empty');
		}

		this.status = NotificationStatus.Rejected;
		this.rejectionReason = reason;
		this.assignedDock = undefined; // Clear any assigned dock
	}

	/**
	 * Check if the notification is in progress (draft)
	 */
	isInProgress(): boolean {
		return this.status === NotificationStatus.InProgress;
	}

	/**
	 * Check if the notification has been submitted for review
	 */
	isSubmitted(): boolean {
		return this.status === NotificationStatus.Submitted;
	}

	/**
	 * Check if the notification has been approved
	 */
	isApproved(): boolean {
		return this.status === NotificationStatus.Approved;
	}

	/**
	 * Check if the notification has been rejected
	 */
	isRejected(): boolean {
		return this.status === NotificationStatus.Rejected;
	}

	/**
	 * Get the duration of the port stay in milliseconds
	 */
	getStayDuration(): number {
		return this.expectedDeparture.getTime() - this.expectedArrival.getTime();
	}

	/**
	 * Get the duration of the port stay in days
	 */
	getStayDurationInDays(): number {
		return this.getStayDuration() / (1000 * 60 * 60 * 24);
	}

	equals(other: Notification): boolean {
		if (!other) {
			return false;
		}
		return this.id === other.id;
	}

	toString(): string {
		return `Notification ${this.id} - Vessel: ${this.vesselIMO.toString()} - Status: ${this.status}`;
	}
}
