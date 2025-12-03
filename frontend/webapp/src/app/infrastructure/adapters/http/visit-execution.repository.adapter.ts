import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { IVisitExecutionRepository } from '@app/domain/repositories/visit-execution.repository.interface';
import { VisitExecution } from '@app/domain/models/notification/visit-execution.entity';
import { VisitExecutionMapper } from '../../mappers/visit-execution.mapper';
import { ApiConfiguration } from '../../../api/api-configuration';
import { HttpErrorMapper } from './error.mapper';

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
	create(notificationId: string, actualArrivalTime: Date, creatorId: string): Observable<VisitExecution> {
		const requestBody = {
			notificationId,
			actualArrivalTime: actualArrivalTime.toISOString(),
			creatorId
		};

		console.log('=== Repository Create Visit Execution ===');
		console.log('Request Body:', requestBody);

		return this.http.post<any>(this.baseUrl, requestBody).pipe(
			map(dto => this.mapper.toDomain(dto)),
			catchError((error: HttpErrorResponse) => {
				console.error('=== Create Visit Execution Error ===');
				console.error('HTTP Error:', error);
				console.error('Status:', error.status);
				console.error('Error body:', error.error);
				if (Array.isArray(error.error)) {
					console.error('Error array:', error.error);
					error.error.forEach((err, index) => {
						console.error(`Error [${index}]:`, err);
					});
				}
				return throwError(() => HttpErrorMapper.toDomainError(error));
			})
		);
	}
}
