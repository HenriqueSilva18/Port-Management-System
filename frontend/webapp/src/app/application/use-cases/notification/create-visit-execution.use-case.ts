import { Injectable, Inject } from '@angular/core';
import { Observable } from 'rxjs';
import { VisitExecution } from '@app/domain/models/notification/visit-execution.entity';
import { IVisitExecutionRepository } from '@app/domain/repositories/visit-execution.repository.interface';

/**
 * CreateVisitExecutionUseCase
 * Application layer use case for creating a visit execution
 * Orchestrates the creation of a visit execution when a vessel arrives
 */
@Injectable({ providedIn: 'root' })
export class CreateVisitExecutionUseCase {
	constructor(
		@Inject('IVisitExecutionRepository') private visitExecutionRepository: IVisitExecutionRepository
	) { }

	/**
	 * Execute the use case to create a visit execution
	 * @param notificationId The ID of the approved notification
	 * @param actualArrivalTime The actual arrival time at the port
	 * @param creatorId The ID of the user creating the execution
	 * @param vesselId The vessel IMO
	 * @param actualDockId Optional dock ID where the vessel will berth
	 * @returns Observable of the created VisitExecution entity
	 */
	execute(notificationId: string, actualArrivalTime: Date, creatorId: string, vesselId: string, actualDockId?: string): Observable<VisitExecution> {
		return this.visitExecutionRepository.create(notificationId, actualArrivalTime, creatorId, vesselId, actualDockId);
	}
}
