import { Injectable } from '@angular/core';
import { VisitExecution } from '../../domain/models/notification/visit-execution.entity';
import { VisitExecutionStatus } from '../../domain/models/notification/visit-execution-status.value-object';
import { IMO } from '../../domain/models/vessel/imo.value-object';

/**
 * VisitExecutionMapper
 * Maps between VisitExecutionDto (API layer) and VisitExecution entity (Domain layer)
 */
@Injectable({ providedIn: 'root' })
export class VisitExecutionMapper {
	/**
	 * Convert a VisitExecutionDto from the API to a VisitExecution domain entity
	 * @param dto The DTO from the API
	 * @returns A VisitExecution domain entity
	 */
	toDomain(dto: any): VisitExecution {
		if (!dto) {
			throw new Error('Cannot map null or undefined VisitExecutionDto to VisitExecution entity');
		}

		console.log('=== VisitExecution Mapper toDomain ===');
		console.log('DTO:', dto);

		const imo = new IMO(dto.vesselIMO || '');
		const status = this.mapStatusToDomain(dto.status);
		const actualArrivalTime = new Date(dto.actualArrivalTime || '');
		const createdAt = new Date(dto.createdAt || '');

		return new VisitExecution(
			dto.id || '',
			dto.notificationId || '',
			imo,
			actualArrivalTime,
			dto.creatorId || '',
			status,
			createdAt
		);
	}

	/**
	 * Map API VisitExecutionStatus string to domain VisitExecutionStatus
	 */
	private mapStatusToDomain(apiStatus: string): VisitExecutionStatus {
		switch (apiStatus) {
			case 'IN_PROGRESS':
				return VisitExecutionStatus.InProgress;
			case 'COMPLETED':
				return VisitExecutionStatus.Completed;
			case 'CANCELLED':
				return VisitExecutionStatus.Cancelled;
			default:
				return VisitExecutionStatus.InProgress;
		}
	}
}
