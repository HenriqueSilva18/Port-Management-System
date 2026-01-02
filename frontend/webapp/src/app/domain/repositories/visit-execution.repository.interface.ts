import { Observable } from 'rxjs';
import { VisitExecution } from '../models/notification/visit-execution.entity';

/**
 * IVisitExecutionRepository Interface
 * Defines the contract for visit execution data access operations
 * This is a port in the hexagonal architecture that will be implemented by infrastructure adapters
 */
export interface IVisitExecutionRepository {
	/**
	 * Retrieve all visit executions from the repository
	 * @returns Observable of an array of VisitExecution entities
	 */
	findAll(): Observable<VisitExecution[]>;

	/**
	 * Find a visit execution by its unique identifier
	 * @param id The visit execution ID to search for
	 * @returns Observable of the VisitExecution entity if found, null otherwise
	 */
	findById(id: string): Observable<VisitExecution | null>;

	/**
	 * Find all visit executions for a specific notification
	 * @param notificationId The notification ID to filter by
	 * @returns Observable of an array of VisitExecution entities
	 */
	findByNotificationId(notificationId: string): Observable<VisitExecution[]>;

	/**
	 * Create a new visit execution in the repository
	 * @param notificationId The ID of the approved notification
	 * @param actualArrivalTime The actual arrival time at the port
	 * @param creatorId The ID of the user creating the execution
	 * @param vesselId The vessel IMO
	 * @param actualDockId Optional dock ID where the vessel will berth
	 * @returns Observable of the created VisitExecution entity
	 */
	create(notificationId: string, actualArrivalTime: Date, creatorId: string, vesselId: string, actualDockId?: string): Observable<VisitExecution>;
}
