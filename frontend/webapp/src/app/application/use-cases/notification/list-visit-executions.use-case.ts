import { Injectable, Inject } from '@angular/core';
import { Observable } from 'rxjs';
import { VisitExecution } from '@app/domain/models/notification/visit-execution.entity';
import { IVisitExecutionRepository } from '@app/domain/repositories/visit-execution.repository.interface';

/**
 * ListVisitExecutionsUseCase
 * Application layer use case for retrieving visit executions
 * Orchestrates the retrieval of visit executions from the repository
 */
@Injectable({ providedIn: 'root' })
export class ListVisitExecutionsUseCase {
	constructor(
		@Inject('IVisitExecutionRepository') private visitExecutionRepository: IVisitExecutionRepository
	) {}

	/**
	 * Execute the use case to list all visit executions
	 * @returns Observable of an array of VisitExecution entities
	 */
	execute(): Observable<VisitExecution[]> {
		return this.visitExecutionRepository.findAll();
	}

	/**
	 * Execute the use case to list visit executions for a specific notification
	 * @param notificationId The notification ID to filter by
	 * @returns Observable of an array of VisitExecution entities
	 */
	executeByNotification(notificationId: string): Observable<VisitExecution[]> {
		return this.visitExecutionRepository.findByNotificationId(notificationId);
	}
}
