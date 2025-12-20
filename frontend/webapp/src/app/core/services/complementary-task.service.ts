import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ComplementaryTask {
    id: string;
    visitExecutionId: string;
    categoryId: string;
    categoryName: string;
    responsible: string;
    startTime: string;
    endTime: string;
    status: 'Planned' | 'Ongoing' | 'Completed' | 'Cancelled';
    impact: 'Parallel' | 'Suspend';
}

export interface CreateTaskDTO {
    visitExecutionId: string;
    categoryId: string;
    responsible: string;
    startTime: string;
    endTime: string;
    impact: string;
}

export interface CategoryDTO {
    id: string;
    name: string;
}

@Injectable({
    providedIn: 'root'
})
export class ComplementaryTaskService {
    private apiUrl = `${environment.apiBaseUrl}/api/ComplementaryTasks`;

    constructor(private http: HttpClient) { }

    createTask(dto: CreateTaskDTO): Observable<ComplementaryTask> {
        return this.http.post<ComplementaryTask>(this.apiUrl, dto);
    }

    getTasksByVisit(visitId: string): Observable<ComplementaryTask[]> {
        return this.http.get<ComplementaryTask[]>(`${this.apiUrl}/visit/${visitId}`);
    }

    getCategories(): Observable<CategoryDTO[]> {
        return this.http.get<CategoryDTO[]>(`${this.apiUrl}/categories`);
    }

    updateTask(id: string, dto: Partial<CreateTaskDTO> & { status?: string }): Observable<ComplementaryTask> {
        return this.http.put<ComplementaryTask>(`${this.apiUrl}/${id}`, dto);
    }
}
