import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of, forkJoin } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import {
    GeneratePlanRequest,
    GeneratedPlan,
    SavePlanRequest,
    SavePlanResponse,
    PaginatedPlansResponse,
    VvnDto,
    OperationPlan,
    Operation,
    CreateOperationPlanRequest,
    UpdatePlanRequest,
    UpdatePlanResponse,
    ResourceWarning
} from '../../domain/models/operation-plan/operation-plan.model';
import { AuthService } from '../auth.service';

/**
 * Search parameters for operation plans (User Story 4.1.3)
 */
export interface SearchPlansParams {
    // Notification filter (NEW)
    notificationId?: string;

    // Date filters (DD-MM-YYYY format)
    startDate?: string;
    endDate?: string;
    date?: string;

    // Vessel filters (US 4.1.3)
    vesselName?: string;    // Partial match on vessel name
    vesselIMO?: string;     // Exact match on vessel IMO

    // Resource filter (US 4.1.3)
    assignedResources?: string; // Comma-separated resource IDs

    // Status filter (comma-separated: TO_START_NO_DELAY, TO_START_DELAYED, STARTED, COMPLETE)
    statuses?: string;

    // Operation type filter
    operationType?: 'LOADING' | 'UNLOADING';

    // Sorting (US 4.1.3)
    sortBy?: 'startTime' | 'createdAt' | 'vesselName';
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
    private authService = inject(AuthService);

    // OEM Backend API base URL (proxied via /api/oem -> localhost:3000/api)
    private readonly baseUrl = '/api/oem';

    /**
     * Convert HTML5 date (YYYY-MM-DD) to backend format (DD-MM-YYYY)
     */
    /**
     * Convert HTML5 date (YYYY-MM-DD) to backend format
     * Using standard ISO format (YYYY-MM-DD) for compatibility
     */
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
     * Updated for new backend structure
     */
    searchPlans(params: SearchPlansParams = {}): Observable<PaginatedPlansResponse> {
        let httpParams = new HttpParams();

        // Notification filter (NEW)
        if (params.notificationId) {
            httpParams = httpParams.set('notificationId', params.notificationId);
        }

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

        // Status filter
        if (params.statuses) httpParams = httpParams.set('statuses', params.statuses);

        // Vessel filters (US 4.1.3)
        if (params.vesselName) httpParams = httpParams.set('vesselName', params.vesselName);
        if (params.vesselIMO) httpParams = httpParams.set('vesselIMO', params.vesselIMO);

        // Resource filter (US 4.1.3)
        if (params.assignedResources) httpParams = httpParams.set('assignedResources', params.assignedResources);

        // Operation type filter
        if (params.operationType) httpParams = httpParams.set('operationType', params.operationType);

        // Sorting
        if (params.sortBy) httpParams = httpParams.set('sortBy', params.sortBy);
        if (params.sortOrder) httpParams = httpParams.set('sortOrder', params.sortOrder);

        // Pagination
        httpParams = httpParams.set('page', (params.page || 1).toString());
        httpParams = httpParams.set('limit', (params.limit || 10).toString());

        return this.http.get<any>(`${this.baseUrl}/operation-plans`, { params: httpParams }).pipe(
            map(response => ({
                data: response.data.map((plan: any) => this.mapPlanFromBackend(plan)),
                pagination: response.pagination
            }))
        );
    }

    /**
     * Map backend plan response to frontend OperationPlan
     */
    private mapPlanFromBackend(plan: any): OperationPlan {
        const operations: Operation[] = (plan.operations || []).map((op: any) => ({
            type: op.type,
            containerIso: op.containerIso,
            sequenceNumber: op.sequenceNumber,
            startTime: op.startTime,
            endTime: op.endTime,
            status: op.status,
            assignedCrane: op.assignedCrane,
            assignedStaff: op.assignedStaff
        }));

        return {
            id: plan.id,
            notificationId: plan.notificationId,
            vesselInfo: plan.vesselInfo ? {
                imo: plan.vesselInfo.imo,
                name: plan.vesselInfo.name,
                assignedDock: plan.vesselInfo.assignedDock
            } : undefined,
            operations: operations,
            delay: plan.delay || 0,  // Map delay from OEM backend
            metadata: {
                creationDate: plan.metadata?.creationDate || plan.createdAt,
                author: plan.metadata?.author || 'System',
                authorId: plan.metadata?.authorId || 'system',
                authorEmail: plan.metadata?.authorEmail || 'system@system',
                algorithmUsed: plan.metadata?.algorithmUsed || 'simple'
            },
            status: this.deriveStatus(operations),
            targetDate: plan.targetDate || (operations.length > 0 ? operations[0].startTime?.split('T')[0] : new Date().toISOString().split('T')[0]),
            createdAt: plan.createdAt,
            updatedAt: plan.updatedAt,
            operationsCount: operations.length,
            loadingCount: operations.filter(op => op.type === 'LOADING').length,
            unloadingCount: operations.filter(op => op.type === 'UNLOADING').length
        };
    }

    /**
     * Derive overall plan status from operations
     */
    private deriveStatus(operations: Operation[]): any {
        if (operations.length === 0) return 'TO_START_NO_DELAY';

        const allComplete = operations.every(op => op.status === 'COMPLETE');
        if (allComplete) return 'COMPLETE';

        const anyStarted = operations.some(op => op.status === 'STARTED');
        if (anyStarted) return 'STARTED';

        const anyDelayed = operations.some(op => op.status === 'TO_START_DELAYED');
        if (anyDelayed) return 'TO_START_DELAYED';

        return 'TO_START_NO_DELAY';
    }

    /**
     * Get operation plan by ID
     */
    getPlanById(id: string): Observable<OperationPlan> {
        return this.http.get<any>(`${this.baseUrl}/operation-plans/${id}`).pipe(
            map(plan => this.mapPlanFromBackend(plan))
        );
    }

    /**
     * Get operation plan by notification ID
     */
    getPlanByNotificationId(notificationId: string): Observable<OperationPlan> {
        return this.http.get<any>(`${this.baseUrl}/operation-plans/notification/${notificationId}`).pipe(
            map(plan => this.mapPlanFromBackend(plan))
        );
    }

    /**
     * Create a new operation plan
     */
    createPlan(request: CreateOperationPlanRequest): Observable<OperationPlan> {
        return this.http.post<any>(`${this.baseUrl}/operation-plans`, request).pipe(
            map(plan => this.mapPlanFromBackend(plan))
        );
    }

    /**
     * Update an operation plan (US 4.1.4)
     * Returns the updated plan along with any resource conflict warnings
     */
    updatePlan(id: string, request: UpdatePlanRequest): Observable<UpdatePlanResponse> {
        return this.http.put<UpdatePlanResponse>(`${this.baseUrl}/operation-plans/${id}`, request).pipe(
            map(response => ({
                ...response,
                plan: this.mapPlanFromBackend(response.plan)
            }))
        );
    }

    /**
     * Validate operation plan changes without saving (US 4.1.4)
     * Returns warnings for resource conflicts without persisting changes
     * Used for validate-before-save flow
     */
    validatePlanChanges(id: string, request: UpdatePlanRequest): Observable<{ warnings: ResourceWarning[] }> {
        return this.http.post<{ warnings: ResourceWarning[] }>(`${this.baseUrl}/operation-plans/${id}/validate`, request);
    }

    /**
     * Get list of saved operation plans (legacy method, uses searchPlans internally)
     */
    getPlans(page: number = 1, limit: number = 10): Observable<PaginatedPlansResponse> {
        return this.searchPlans({ page, limit });
    }

    /**
     * Generate a plan preview (does not save) - for scheduling
     */
    generatePlanPreview(request: GeneratePlanRequest): Observable<GeneratedPlan> {
        return this.http.post<GeneratedPlan>(`${this.baseUrl}/plans/generate`, request);
    }

    /**
     * Save a confirmed plan - for scheduling
     */
    savePlan(request: SavePlanRequest): Observable<SavePlanResponse> {
        return this.http.post<SavePlanResponse>(`${this.baseUrl}/plans/save`, request);
    }

    /**
     * Get missing operation plans for a specific date
     * Fetches notifications for the date and compares with existing operation plans
     * Returns notifications that don't have associated operation plans
     */
    getMissingPlans(date: string): Observable<VvnDto[]> {
        console.log(`[PlanningService] getMissingPlans called for date: ${date}`);

        // Fetch both notifications and operation plans for the date
        const notificationsUrl = `/api/Notification?startDate=${date}&endDate=${date}&status=2`;
        const plansParams: SearchPlansParams = {
            date: date, // Pass YYYY-MM-DD directly, searchPlans will convert it
            limit: 100
        };

        // Requests
        const notifications$ = this.http.get<any[]>(notificationsUrl);
        const plans$ = this.searchPlans(plansParams);

        return forkJoin([notifications$, plans$]).pipe(
            map(([notifications, plansResponse]) => {
                const notifs = notifications || [];
                console.log(`[PlanningService] Found ${notifs.length} approved notifications for ${date}`);

                // Set of notification IDs that already have plans
                const existingPlanNotificationIds = new Set(
                    plansResponse.data.map((p: OperationPlan) => p.notificationId)
                );

                console.log(`[PlanningService] Found ${existingPlanNotificationIds.size} existing plans for ${date}`);

                // Filter notifications that DON'T have a plan
                const missing = notifs.filter(n => !existingPlanNotificationIds.has(n.id));
                console.log(`[PlanningService] Missing plans count: ${missing.length}`);

                // Map to DTO
                return missing.map(notif => ({
                    id: notif.id,
                    vesselId: notif.vesselIMO || notif.id,
                    vesselName: notif.vesselName || notif.vesselIMO || 'Unknown Vessel',
                    estimatedArrival: notif.expectedArrival || notif.estimatedArrival,
                    estimatedDeparture: notif.expectedDeparture || notif.estimatedDeparture,
                    berthId: notif.assignedDock || notif.berthId || 'N/A',
                    status: notif.status || 'PENDING'
                } as VvnDto));
            })
        );
    }


    /**
     * Regenerate plans for a specific date
     */
    regeneratePlans(request: GeneratePlanRequest): Observable<any> {
        // Convert date from YYYY-MM-DD to DD-MM-YYYY for backend
        const convertedDate = this.convertToBackendDate(request.targetDate);

        return this.http.post<{ message: string }>(`${this.baseUrl}/operation-plans/regenerate`, {
            date: convertedDate,
            algorithmType: request.algorithmType
        });
    }

    // ============================================
    // IARTI Integration - Generate Operation Plans
    // ============================================

    // IARTI API base URL (proxied via /api/iarti -> IARTI server)
    private readonly iartiUrl = '/api/iarti';

    /**
     * Generate operation plans for a specific date via IARTI
     * This calls the Prolog scheduling engine which fetches notifications
     * from the C# backend and generates plans for each.
     * Sends the logged-in user's email as the author.
     * @param date Target date in YYYY-MM-DD format
     * @param algorithm Optional scheduling algorithm to use (defaults to operation-plan-generator-v2)
     */
    generateOperationPlansForDate(date: string, algorithm?: string): Observable<GenerateOperationPlansResponse> {
        // Get user info from auth service (Signals need to be invoked with ())
        const author = this.authService.userName() || 'IARTI System';
        const authorId = this.authService.userId() || 'iarti-scheduler';
        const authorEmail = this.authService.userEmail() || 'iarti@system';

        console.log('[PLANNING] Generating plans with author info:', { author, authorId, authorEmail, algorithm });

        return this.http.post<GenerateOperationPlansResponse>(
            `${this.iartiUrl}/generate-operation-plans`,
            { date, author, authorId, authorEmail, algorithm: algorithm || 'operation-plan-generator-v2' }
        ).pipe(
            map(response => ({
                ...response,
                plans: response.plans.map(plan => this.mapGeneratedPlan(plan))
            }))
        );
    }

    /**
     * Map IARTI generated plan to frontend OperationPlan format
     */
    private mapGeneratedPlan(plan: any): OperationPlan {
        const operations = (plan.operations || []).map((op: any) => ({
            type: op.type,
            containerIso: op.containerIso,
            sequenceNumber: op.sequenceNumber,
            startTime: op.startTime,
            endTime: op.endTime,
            status: op.status,
            assignedCrane: op.assignedCrane,
            assignedStaff: op.assignedStaff
        }));

        return {
            notificationId: plan.notificationId,
            operations: operations,
            delay: plan.delay || 0,  // Delay in minutes from IARTI
            metadata: {
                creationDate: new Date().toISOString(),
                author: plan.metadata?.author || 'IARTI',
                authorId: plan.metadata?.authorId || 'iarti-scheduler',
                authorEmail: plan.metadata?.authorEmail || 'iarti@scheduler',
                algorithmUsed: plan.metadata?.algorithmUsed || 'operation-plan-generator'
            },
            status: 'TO_START_NO_DELAY',
            targetDate: operations.length > 0 ? operations[0].startTime?.split('T')[0] : new Date().toISOString().split('T')[0],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            operationsCount: operations.length,
            loadingCount: operations.filter((op: any) => op.type === 'LOADING').length,
            unloadingCount: operations.filter((op: any) => op.type === 'UNLOADING').length,
            id: '' // Will be assigned when saved
        };
    }
}

/**
 * Response from IARTI generate-operation-plans endpoint
 */
export interface GenerateOperationPlansResponse {
    status: string;
    algorithm: string;
    date: string;
    plans: OperationPlan[];
    notificationsProcessed: number;
    totalDelay: number;  // Total delay in minutes for all vessels
    computationTime: number;
}
