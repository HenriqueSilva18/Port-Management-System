import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap, map } from 'rxjs/operators';
import { VesselVisitExecutionDto, VveFilters, VveListResponse, CreateVveRequest, UpdateVveRequest, UpdateExecutedOperationsRequest, ExecutedOperationDto, RecordBerthRequest, VveUpdateLogDto, ComparisonResultDto, CompleteVveRequest } from '../../api/models/vve.models';
import { environment } from '../../../environments/environment';
import { calculateDelay, calculateTotalDelay } from '../utils/delay.utils';

/**
 * Service for Vessel Visit Execution API calls
 * US 4.1.7 - Create VVE on vessel arrival
 * US 4.1.8 - Update VVE with berth/dock
 * US 4.1.9 - Update VVE with executed operations
 * US 4.1.10 - VVE Search and Listing
 */
@Injectable({
    providedIn: 'root'
})
export class VveService {
    private readonly apiUrl = `${environment.oemBackendUrl}/api/vessel-visit-executions`;

    constructor(private http: HttpClient) { }

    /**
     * US 4.1.7: Create a new VVE when vessel arrives
     */
    createVVE(request: CreateVveRequest): Observable<VesselVisitExecutionDto> {
        return this.http.post<VesselVisitExecutionDto>(this.apiUrl, request);
    }

    /**
     * US 4.1.8 & 4.1.9: Update VVE with berth/dock/operations
     */
    updateVVE(id: string, request: UpdateVveRequest): Observable<VesselVisitExecutionDto> {
        return this.http.put<VesselVisitExecutionDto>(`${this.apiUrl}/${id}`, request);
    }

    /**
     * US 4.1.9: Update executed operations with operator tracking
     * Allows logistics operator to modify start/end times and resources
     */
    updateExecutedOperations(id: string, request: UpdateExecutedOperationsRequest): Observable<VesselVisitExecutionDto> {
        return this.http.patch<VesselVisitExecutionDto>(`${this.apiUrl}/${id}/operations`, request);
    }

    /**
     * US 4.1.8: Record arrival time
     */
    recordArrival(id: string, arrivalTime: string): Observable<VesselVisitExecutionDto> {
        return this.http.post<VesselVisitExecutionDto>(`${this.apiUrl}/${id}/arrival`, {
            arrivalTime
        });
    }

    /**
     * US 4.1.8: Record berth time and dock
     * Automatically detects dock discrepancy from planned dock
     */
    recordBerthAndDock(id: string, request: RecordBerthRequest): Observable<VesselVisitExecutionDto> {
        return this.http.patch<VesselVisitExecutionDto>(`${this.apiUrl}/${id}/berth-dock`, request);
    }

    /**
     * US 4.1.8: Get update logs for a VVE (audit trail)
     */
    getUpdateLogs(id: string): Observable<VveUpdateLogDto[]> {
        return this.http.get<VveUpdateLogDto[]>(`${this.apiUrl}/${id}/update-logs`);
    }

    /**
     * US 4.1.11: Record departure time (mark VVE complete)
     */
    recordDeparture(id: string, departureTime: string): Observable<VesselVisitExecutionDto> {
        return this.http.post<VesselVisitExecutionDto>(`${this.apiUrl}/${id}/departure`, {
            departureTime
        });
    }

    /**
     * US 4.1.11: Complete VVE with unberth and departure times
     */
    completeVVE(id: string, request: CompleteVveRequest): Observable<VesselVisitExecutionDto> {
        return this.http.post<VesselVisitExecutionDto>(`${this.apiUrl}/${id}/complete`, request);
    }

    /**
     * Search and list VVEs with filters and pagination
     * Returns empty data if backend is unavailable or returns error
     * Enriches VVE data with delay calculations (vve-delay-display feature)
     */
    searchVVEs(
        filters: VveFilters,
        page: number = 1,
        limit: number = 10
    ): Observable<VveListResponse> {
        let params = new HttpParams()
            .set('page', page.toString())
            .set('limit', limit.toString());

        if (filters.vesselId) {
            params = params.set('vesselId', filters.vesselId);
        }
        if (filters.operationPlanId) {
            params = params.set('operationPlanId', filters.operationPlanId);
        }
        if (filters.status) {
            params = params.set('status', filters.status);
        }
        if (filters.arrivalAfter) {
            params = params.set('arrivalAfter', filters.arrivalAfter);
        }
        if (filters.arrivalBefore) {
            params = params.set('arrivalBefore', filters.arrivalBefore);
        }

        console.log('[VVE Service] Search filters:', filters);
        console.log('[VVE Service] HTTP params:', params.toString());

        return this.http.get<VveListResponse>(this.apiUrl, { params }).pipe(
            map(response => ({
                ...response,
                data: response.data.map(vve => this.enrichWithDelayCalculations(vve))
            })),
            tap(response => {
                console.log('[VVE Service] Search response - Total records:', response.data.length);
                console.log('[VVE Service] Search response - Statuses:', response.data.map(d => d.status));
            })
        );
    }

    /**
     * Get a single VVE by ID
     * Enriches VVE data with delay calculations (vve-delay-display feature)
     */
    getVVEById(id: string): Observable<VesselVisitExecutionDto> {
        return this.http.get<VesselVisitExecutionDto>(`${this.apiUrl}/${id}`).pipe(
            map(vve => this.enrichWithDelayCalculations(vve))
        );
    }

    /**
     * Enrich VVE with delay calculations (vve-delay-display feature - Requirement 6.1)
     * Calculates arrival, departure, and total delays based on expected vs actual times
     * @param vve - The VVE to enrich
     * @returns VVE with calculated delay fields
     */
    private enrichWithDelayCalculations(vve: VesselVisitExecutionDto): VesselVisitExecutionDto {
        // Calculate delays if expected times are available
        const arrivalDelay = calculateDelay(vve.actualArrival, vve.expectedArrival);
        const departureDelay = calculateDelay(vve.actualDeparture, vve.expectedDeparture);
        const totalDelay = calculateTotalDelay(arrivalDelay, departureDelay);

        return {
            ...vve,
            arrivalDelay: arrivalDelay ?? vve.arrivalDelay,
            departureDelay: departureDelay ?? vve.departureDelay,
            totalDelay: totalDelay ?? vve.totalDelay
        };
    }

    /**
     * Compare VVE execution with planned operations
     * Returns deviations for arrival, departure, and individual operations
     */
    compareWithPlan(id: string): Observable<ComparisonResultDto> {
        return this.http.get<ComparisonResultDto>(`${this.apiUrl}/${id}/compare-plan`);
    }

    /**
     * Delete a VVE (Admin only)
     * Cannot delete completed VVEs
     */
    deleteVVE(id: string): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${id}`);
    }

    /**
     * Check if a VVE already exists for a notification
     */
    checkNotificationVve(notificationId: string): Observable<{ exists: boolean }> {
        const url = `${this.apiUrl}/check-notification/${notificationId}`;
        console.log('[VVE Service] Checking VVE for notification:', notificationId, 'URL:', url);
        return this.http.get<{ exists: boolean }>(url).pipe(
            tap(result => console.log('[VVE Service] Check result:', result))
        );
    }
}
