import { IMO } from '../vessel/imo.value-object';
import { VisitExecutionStatus } from './visit-execution-status.value-object';

/**
 * VisitExecution Entity
 * Represents a vessel visit execution record in the system
 * Created when a vessel actually arrives at the port
 */
export class VisitExecution {
	constructor(
		public readonly id: string,
		public readonly notificationId: string,
		public readonly vesselIMO: IMO,
		public readonly actualArrivalTime: Date,
		public readonly creatorId: string,
		public status: VisitExecutionStatus,
		public readonly createdAt: Date
	) {
		// Validation
		if (!id || id.trim().length === 0) {
			throw new Error('Visit Execution ID cannot be empty');
		}
		if (!notificationId || notificationId.trim().length === 0) {
			throw new Error('Notification ID cannot be empty');
		}
		if (!vesselIMO) {
			throw new Error('Vessel IMO cannot be null or undefined');
		}
		if (!actualArrivalTime) {
			throw new Error('Actual arrival time cannot be null or undefined');
		}
		if (!creatorId || creatorId.trim().length === 0) {
			throw new Error('Creator ID cannot be empty');
		}
		if (status === null || status === undefined) {
			throw new Error('Visit Execution status cannot be null or undefined');
		}
		if (!createdAt) {
			throw new Error('Created at date cannot be null or undefined');
		}
	}

	/**
	 * Check if the visit execution is in progress
	 */
	isInProgress(): boolean {
		return this.status === VisitExecutionStatus.InProgress;
	}

	/**
	 * Check if the visit execution has been completed
	 */
	isCompleted(): boolean {
		return this.status === VisitExecutionStatus.Completed;
	}

	/**
	 * Check if the visit execution has been cancelled
	 */
	isCancelled(): boolean {
		return this.status === VisitExecutionStatus.Cancelled;
	}

	equals(other: VisitExecution): boolean {
		if (!other) {
			return false;
		}
		return this.id === other.id;
	}

	toString(): string {
		return `VisitExecution ${this.id} - Notification: ${this.notificationId} - Status: ${this.status}`;
	}
}
