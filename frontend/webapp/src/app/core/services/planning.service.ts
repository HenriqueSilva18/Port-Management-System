/**
 * Planning Service
 * Handles API communication for operation plan generation and saving
 * User Story 4.1.2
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

@Injectable({
    providedIn: 'root'
})
export class PlanningService {
    private http = inject(HttpClient);

    // OEM Backend API base URL (proxied via /api/oem -> localhost:3000/api)
    private readonly baseUrl = '/api/oem';

    /**
     * Get list of saved operation plans
     * NOTE: Currently returns empty list - list endpoint not yet implemented on backend
     */
    /**
     * Get list of saved operation plans
     */
    getPlans(page: number = 1, limit: number = 10): Observable<PaginatedPlansResponse> {
        let params = new HttpParams()
            .set('page', page.toString())
            .set('limit', limit.toString());

        return this.http.get<any>(`${this.baseUrl}/plans`, { params }).pipe(
            map(response => ({
                data: response.data.map((plan: any) => ({
                    id: plan.id,
                    targetDate: plan.targetDate,
                    vvnCount: plan.metadata?.vvnCount || 1, // Default to 1 if missing in DTO
                    operationsCount: plan.operationsCount,
                    metadata: {
                        creationDate: plan.createdAt,
                        author: plan.metadata?.author || 'System',
                        authorId: plan.metadata?.authorId || 'system',
                        algorithmUsed: plan.metadata?.algorithmUsed || 'simple'
                    },
                    status: 'SAVED',
                    vvnSummaries: plan.vvnSummaries,
                    plannedOperations: plan.plannedOperations
                })),
                pagination: response.pagination
            }))
        );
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

