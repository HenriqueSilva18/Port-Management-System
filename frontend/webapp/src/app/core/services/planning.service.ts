/**
 * Planning Service
 * Handles API communication for operation plan generation and saving
 * User Story 4.1.2 & 4.1.3
 */
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map } from 'rxjs/operators';
import {
    GeneratePlanRequest,
    GeneratedPlan,
    SavePlanRequest,
    SavePlanResponse,
    PaginatedPlansResponse,
    VvnDto
} from '../../domain/models/operation-plan/operation-plan.model';

/**
 * Search parameters for operation plans (User Story 4.1.3)
 */
export interface SearchPlansParams {
    // Date filters (DD-MM-YYYY format)
    startDate?: string;
    endDate?: string;
    date?: string;

    // Vessel filters
    vesselId?: string;
    vesselName?: string;

    // Dock filter (comma-separated)
    dockIds?: string;

    // Status filter (comma-separated: DRAFT, SAVED, ACTIVE, COMPLETED)
    statuses?: string;

    // Sorting
    sortBy?: 'startTime' | 'vesselName' | 'expectedDelay' | 'createdAt';
    sortOrder?: 'asc' | 'desc';

    // Pagination
    page?: number;
    limit?: number;
}

@Injectable({
    providedIn: 'root'
})
export class PlanningService {
    private http = inject(HttpClient);

    // OEM Backend API base URL (proxied via /api/oem -> localhost:3000/api)
    private readonly baseUrl = '/api/oem';

    /**
     * Convert HTML5 date (YYYY-MM-DD) to backend format (DD-MM-YYYY)
     */
    private convertToBackendDate(htmlDate: string): string {
        if (!htmlDate) return '';
        const [year, month, day] = htmlDate.split('-');
        return `${day}-${month}-${year}`;
    }

    /**
     * Search and list operation plans with filters
     * Implements User Story 4.1.3
     */
    searchPlans(params: SearchPlansParams = {}): Observable<PaginatedPlansResponse> {
        let httpParams = new HttpParams();

        // Date filters (convert from YYYY-MM-DD to DD-MM-YYYY)
        if (params.startDate) {
            httpParams = httpParams.set('startDate', this.convertToBackendDate(params.startDate));
        }
        if (params.endDate) {
            httpParams = httpParams.set('endDate', this.convertToBackendDate(params.endDate));
        }
        if (params.date) {
            httpParams = httpParams.set('date', this.convertToBackendDate(params.date));
        }

        // Vessel filters
        if (params.vesselId) httpParams = httpParams.set('vesselId', params.vesselId);
        if (params.vesselName) httpParams = httpParams.set('vesselName', params.vesselName);

        // Dock filter
        if (params.dockIds) httpParams = httpParams.set('dockIds', params.dockIds);

        // Status filter
        if (params.statuses) httpParams = httpParams.set('statuses', params.statuses);

        // Sorting
        if (params.sortBy) httpParams = httpParams.set('sortBy', params.sortBy);
        if (params.sortOrder) httpParams = httpParams.set('sortOrder', params.sortOrder);

        // Pagination
        httpParams = httpParams.set('page', (params.page || 1).toString());
        httpParams = httpParams.set('limit', (params.limit || 10).toString());

        return this.http.get<any>(`${this.baseUrl}/operation-plans`, { params: httpParams }).pipe(
            map(response => ({
                data: response.data.map((plan: any) => ({
                    id: plan.id,
                    targetDate: plan.targetDate,
                    vvnCount: plan.metadata?.vvnCount || 1,
                    operationsCount: plan.operationsCount,
                    metadata: {
                        creationDate: plan.createdAt,
                        author: plan.metadata?.author || 'System',
                        authorId: plan.metadata?.authorId || 'system',
                        algorithmUsed: plan.metadata?.algorithmUsed || 'simple'
                    },
                    status: plan.status || 'SAVED',
                    vvnSummaries: plan.vvnSummaries,
                    plannedOperations: plan.plannedOperations
                })),
                pagination: response.pagination
            }))
        );
    }

    /**
     * Get list of saved operation plans (legacy method, uses searchPlans internally)
     */
    getPlans(page: number = 1, limit: number = 10): Observable<PaginatedPlansResponse> {
        return this.searchPlans({ page, limit });
    }

    /**
     * Generate a plan preview (does not save)
     */
    generatePlanPreview(request: GeneratePlanRequest): Observable<GeneratedPlan> {
        return this.http.post<GeneratedPlan>(`${this.baseUrl}/plans/generate`, request);
    }

    /**
     * Save a confirmed plan
     */
    savePlan(request: SavePlanRequest): Observable<SavePlanResponse> {
        return this.http.post<SavePlanResponse>(`${this.baseUrl}/plans/save`, request);
    }

    /**
     * Get missing operation plans for a specific date
     */
    getMissingPlans(date: string): Observable<VvnDto[]> {
        const params = new HttpParams().set('date', date);
        return this.http.get<VvnDto[]>(`${this.baseUrl}/operation-plans/missing`, { params });
    }

    /**
     * Regenerate plans for a specific date
     */
    regeneratePlans(request: GeneratePlanRequest): Observable<any> {
        return this.http.post<{ message: string }>(`${this.baseUrl}/operation-plans/regenerate`, {
            date: request.targetDate,
            algorithmType: request.algorithmType
        });
    }
}

