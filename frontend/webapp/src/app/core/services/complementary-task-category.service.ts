/**
 * Complementary Task Category Service
 * API communication for complementary task category management
 * User Story 4.1.14
 */
import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
    ComplementaryTaskCategory,
    CreateComplementaryTaskCategoryRequest,
    UpdateComplementaryTaskCategoryRequest,
    ComplementaryTaskCategoryFilters
} from '../../domain/models/complementary-task-category/complementary-task-category.model';

@Injectable({
    providedIn: 'root'
})
export class ComplementaryTaskCategoryService {
    private http = inject(HttpClient);

    // OEM Backend API base URL (task-categories in MongoDB)
    private readonly baseUrl = `${environment.oemBackendUrl}/api/task-categories`;

    /**
     * Get all categories with optional filters
     */
    getCategories(filters?: ComplementaryTaskCategoryFilters): Observable<ComplementaryTaskCategory[]> {
        let params = new HttpParams();

        if (filters?.code) {
            params = params.set('code', filters.code);
        }
        if (filters?.name) {
            params = params.set('name', filters.name);
        }

        return this.http.get<ComplementaryTaskCategory[]>(this.baseUrl, { params });
    }

    /**
     * Get category by code
     */
    getCategory(code: string): Observable<ComplementaryTaskCategory> {
        return this.http.get<ComplementaryTaskCategory>(`${this.baseUrl}/${code}`);
    }

    /**
     * Create a new category
     */
    createCategory(request: CreateComplementaryTaskCategoryRequest): Observable<ComplementaryTaskCategory> {
        return this.http.post<ComplementaryTaskCategory>(this.baseUrl, request);
    }

    /**
     * Update a category
     */
    updateCategory(code: string, request: UpdateComplementaryTaskCategoryRequest): Observable<ComplementaryTaskCategory> {
        return this.http.put<ComplementaryTaskCategory>(`${this.baseUrl}/${code}`, request);
    }

    /**
     * Delete a category
     */
    deleteCategory(code: string): Observable<void> {
        return this.http.delete<void>(`${this.baseUrl}/${code}`);
    }
}
