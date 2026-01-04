/**
 * Incident Type Service
 * API communication for incident type management
 * User Story 4.1.12
 */
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
    IncidentType,
    CreateIncidentTypeRequest,
    UpdateIncidentTypeRequest,
    IncidentTypeFilters
} from '../../domain/models/incident-type/incident-type.model';

@Injectable({
    providedIn: 'root'
})
export class IncidentTypeService {
    private http = inject(HttpClient);

    // OEM Backend API base URL (proxied via /api/oem -> localhost:3000/api)
    private readonly baseUrl = '/api/oem/incident-types';

    /**
     * Get all incident types with optional filters
     */
    getIncidentTypes(filters?: IncidentTypeFilters): Observable<IncidentType[]> {
        let params = new HttpParams();

        if (filters?.severity) {
            params = params.set('severity', filters.severity);
        }
        if (filters?.parentId !== undefined) {
            params = params.set('parentId', filters.parentId === null ? 'null' : filters.parentId);
        }
        if (filters?.name) {
            params = params.set('name', filters.name);
        }

        console.log('[IncidentTypeService] Fetching incident types from:', this.baseUrl);
        return this.http.get<any>(this.baseUrl, { params }).pipe(
            map(response => {
                console.log('[IncidentTypeService] Raw response:', response);
                // Handle both array and paginated response
                const types = Array.isArray(response) ? response : (response.data || []);
                console.log('[IncidentTypeService] Processed incident types:', types?.length || 0);
                return types as IncidentType[];
            })
        );
    }

    /**
     * Get incident type by code
     */
    getIncidentType(code: string): Observable<IncidentType> {
        return this.http.get<IncidentType>(`${this.baseUrl}/${code}`);
    }

    /**
     * Get children of an incident type
     */
    getChildren(parentCode: string): Observable<IncidentType[]> {
        return this.http.get<IncidentType[]>(`${this.baseUrl}/${parentCode}/children`);
    }

    /**
     * Create a new incident type
     */
    createIncidentType(request: CreateIncidentTypeRequest): Observable<IncidentType> {
        return this.http.post<IncidentType>(this.baseUrl, request);
    }

    /**
     * Update an incident type
     */
    updateIncidentType(code: string, request: UpdateIncidentTypeRequest): Observable<IncidentType> {
        return this.http.put<IncidentType>(`${this.baseUrl}/${code}`, request);
    }

    /**
     * Delete an incident type
     */
    deleteIncidentType(code: string): Observable<void> {
        return this.http.delete<void>(`${this.baseUrl}/${code}`);
    }

    /**
     * Get all incident types with parent names resolved
     * Enriches the list by mapping parentId to parentName
     */
    getIncidentTypesWithParentNames(filters?: IncidentTypeFilters): Observable<IncidentType[]> {
        return this.getIncidentTypes(filters).pipe(
            map(types => {
                const typeMap = new Map<string, IncidentType>();
                types.forEach(t => typeMap.set(t.code, t));

                return types.map(t => ({
                    ...t,
                    parentName: t.parentId ? typeMap.get(t.parentId)?.name : undefined
                }));
            })
        );
    }
}
