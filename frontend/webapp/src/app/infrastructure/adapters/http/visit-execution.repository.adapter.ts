import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { IVisitExecutionRepository } from '@app/domain/repositories/visit-execution.repository.interface';
import { VisitExecution } from '@app/domain/models/notification/visit-execution.entity';
import { VisitExecutionMapper } from '../../mappers/visit-execution.mapper';
import { ApiConfiguration } from '../../../api/api-configuration';
import { HttpErrorMapper } from './error.mapper';
import { environment } from '../../../../environments/environment';
import { VisitExecutionStatus } from '@app/domain/models/notification/visit-execution-status.value-object';
import { IMO } from '@app/domain/models/vessel/imo.value-object';

/**
 * VisitExecutionRepositoryAdapter
 * HTTP adapter that implements IVisitExecutionRepository interface
 * Translates domain operations to HTTP API calls and maps DTOs to domain entities
 */
@Injectable({
	providedIn: 'root'
})
export class VisitExecutionRepositoryAdapter implements IVisitExecutionRepository {
	private readonly baseUrl: string;

	constructor(
		private http: HttpClient,
		private config: ApiConfiguration,
		private mapper: VisitExecutionMapper
	) {
		this.baseUrl = `${this.config.rootUrl}/api/VisitExecution`;
	}

	/**
	 * Retrieve all visit executions from the API
	 */
	findAll(): Observable<VisitExecution[]> {
		return this.http.get<any[]>(this.baseUrl).pipe(
			map(dtos => dtos.map(dto => this.mapper.toDomain(dto))),
			catchError((error: HttpErrorResponse) =>
				throwError(() => HttpErrorMapper.toDomainError(error))
			)
		);
	}

	/**
	 * Find a visit execution by its unique identifier
	 */
	findById(id: string): Observable<VisitExecution | null> {
		return this.http.get<any>(`${this.baseUrl}/${id}`).pipe(
			map(dto => this.mapper.toDomain(dto)),
			catchError((error: HttpErrorResponse) => {
				if (error.status === 404) {
					return of(null);
				}
				return throwError(() => HttpErrorMapper.toDomainError(error));
			})
		);
	}

	/**
	 * Find all visit executions for a specific notification
	 */
	findByNotificationId(notificationId: string): Observable<VisitExecution[]> {
		return this.http.get<any[]>(`${this.baseUrl}/notification/${notificationId}`).pipe(
			map(dtos => dtos.map(dto => this.mapper.toDomain(dto))),
			catchError((error: HttpErrorResponse) =>
				throwError(() => HttpErrorMapper.toDomainError(error))
			)
		);
	}

	/**
	 * Create a new visit execution
	 */
	/**
	 * Create a new visit execution (OEM Backend)
	 */
	create(notificationId: string, actualArrivalTime: Date, creatorId: string, vesselId: string, actualDockId?: string): Observable<VisitExecution> {
		const url = `${environment.oemBackendUrl}/api/vessel-visit-executions`;
		const requestBody: any = {
			vesselId: vesselId,
			notificationId: notificationId,
			actualArrival: actualArrivalTime.toISOString(),
			status: 'IN_PROGRESS'
		};

		// Add actualDockId if provided
		if (actualDockId) {
			requestBody.actualDockId = actualDockId;
		}

		console.log('=== Repository Create Visit Execution (OEM) ===');
		console.log('URL:', url);
		console.log('Notification ID argument:', notificationId);
		console.log('Notification ID type:', typeof notificationId);
		console.log('Notification ID === undefined?', notificationId === undefined);
		console.log('Notification ID === null?', notificationId === null);
		console.log('Request Body:', requestBody);
		console.log('Request Body stringified:', JSON.stringify(requestBody, null, 2));

		return this.http.post<any>(url, requestBody).pipe(
			tap(response => {
				console.log('=== OEM Backend Response ===');
				console.log('Response:', response);
				console.log('Response notificationId:', response.notificationId);
			}),
			map(dto => {
				// Manually map OEM DTO to Domain Entity to preserve context (NotificationId, CreatorId)
				// OEM DTO: { id, vesselId, actualArrival, status, createdAt, ... }
				const imo = new IMO(dto.vesselId || vesselId);
				const status = VisitExecutionStatus.InProgress; // Default since we just created it
				const arrival = new Date(dto.actualArrival || actualArrivalTime);
				const created = new Date(dto.createdAt || new Date());

				return new VisitExecution(
					dto.id,
					notificationId,
					imo,
					arrival,
					creatorId,
					status,
					created
				);
			}),
			catchError((error: HttpErrorResponse) => {
				console.error('=== Create Visit Execution Error ===');
				console.error('HTTP Error:', error);
				if (Array.isArray(error.error)) {
					error.error.forEach((err: any) => console.error('Error:', err));
				}
				return throwError(() => HttpErrorMapper.toDomainError(error));
			})
		);
	}
}
