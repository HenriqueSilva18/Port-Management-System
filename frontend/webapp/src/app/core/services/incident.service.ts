/**
 * Incident Service
 * Service to interact with the OEM Backend for incident management
 * User Story 4.1.13
 */

import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
    Incident,
    CreateIncidentRequest,
    UpdateIncidentRequest,
    ResolveIncidentRequest,
    AssociateVveRequest,
    IncidentFilters,
    PaginatedIncidents
} from '@app/domain/models/incident/incident.model';

@Injectable({
    providedIn: 'root'
})
export class IncidentService {
    private readonly http = inject(HttpClient);
    // Use proxy pattern consistent with IncidentTypeService
    private readonly baseUrl = '/api/oem/incidents';

    /**
     * Get all incidents with filters and pagination
     */
    getAll(filters?: IncidentFilters, page = 1, limit = 10): Observable<PaginatedIncidents> {
        let params = new HttpParams()
            .set('page', page.toString())
            .set('limit', limit.toString());

        if (filters) {
            if (filters.vveId) params = params.set('vveId', filters.vveId);
            if (filters.vesselImo) params = params.set('vesselImo', filters.vesselImo);
            if (filters.incidentTypeId) params = params.set('incidentTypeId', filters.incidentTypeId);
            if (filters.description) params = params.set('description', filters.description);
            if (filters.severity) params = params.set('severity', filters.severity);
            if (filters.status) params = params.set('status', filters.status);
            if (filters.isActive !== undefined) params = params.set('isActive', filters.isActive.toString());
            if (filters.startTimeAfter) params = params.set('startTimeAfter', filters.startTimeAfter);
            if (filters.startTimeBefore) params = params.set('startTimeBefore', filters.startTimeBefore);
        }

        return this.http.get<PaginatedIncidents>(this.baseUrl, { params });
    }

    /**
     * Get all active incidents (no end time)
     */
    getActive(): Observable<Incident[]> {
        return this.http.get<Incident[]>(`${this.baseUrl}/active`);
    }

    /**
     * Get incident by ID
     */
    getById(id: string): Observable<Incident> {
        return this.http.get<Incident>(`${this.baseUrl}/${id}`);
    }

    /**
     * Create a new incident
     */
    create(request: CreateIncidentRequest): Observable<Incident> {
        return this.http.post<Incident>(this.baseUrl, request);
    }

    /**
     * Update an incident
     */
    update(id: string, request: UpdateIncidentRequest): Observable<Incident> {
        return this.http.put<Incident>(`${this.baseUrl}/${id}`, request);
    }

    /**
     * Resolve an incident (set end time - duration auto-computed by backend)
     */
    resolve(id: string, request: ResolveIncidentRequest): Observable<Incident> {
        return this.http.post<Incident>(`${this.baseUrl}/${id}/resolve`, request);
    }

    /**
     * Associate a VVE with an incident
     */
    associateVve(incidentId: string, request: AssociateVveRequest): Observable<Incident> {
        return this.http.post<Incident>(`${this.baseUrl}/${incidentId}/vves`, request);
    }

    /**
     * Detach a VVE from an incident
     */
    detachVve(incidentId: string, vveId: string): Observable<Incident> {
        return this.http.delete<Incident>(`${this.baseUrl}/${incidentId}/vves/${vveId}`);
    }

    /**
     * Add a note to an incident
     */
    addNote(incidentId: string, text: string, addedBy: string): Observable<Incident> {
        return this.http.post<Incident>(`${this.baseUrl}/${incidentId}/notes`, { text, addedBy });
    }

    /**
     * Delete an incident
     */
    delete(id: string): Observable<void> {
        return this.http.delete<void>(`${this.baseUrl}/${id}`);
    }
}
