/**
 * NotificationStatus Value Object
 * Represents the possible states of a notification in the system
 * Maps to backend enum values
 */
export enum NotificationStatus {
	InProgress = 0,   // Being drafted or modified by the agent
	Submitted = 1,    // Submitted for approval by the Port Authority
	Approved = 2,     // Approved by the Port Authority, dock assigned
	Rejected = 3,     // Rejected by the Port Authority, reason provided
	Withdrawn = 4     // Withdrawn by the agent before a decision was made
}
