import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiConfiguration } from '../../api/api-configuration';
import { PhysicalResourceDto } from '../../api/models/physical-resource-dto';

@Injectable({ providedIn: 'root' })
export class ResourcesService {
	private readonly http = inject(HttpClient);
	private readonly config = inject(ApiConfiguration);

	searchPhysicalResources(params: { code?: string; description?: string; type?: string; status?: string }): Observable<PhysicalResourceDto[]> {
		let httpParams = new HttpParams();
		if (params.code) httpParams = httpParams.set('code', params.code);
		if (params.description) httpParams = httpParams.set('description', params.description);
		if (params.type) httpParams = httpParams.set('type', params.type);
		if (params.status) httpParams = httpParams.set('status', params.status);
		return this.http.get<PhysicalResourceDto[]>(`${this.config.rootUrl}/api/PhysicalResource`, { params: httpParams });
	}

	createPhysicalResource(params: { body: any }): Observable<PhysicalResourceDto> {
		return this.http.post<PhysicalResourceDto>(`${this.config.rootUrl}/api/PhysicalResource`, params.body);
	}

	updatePhysicalResource(params: { code: string; body: any }): Observable<PhysicalResourceDto> {
		return this.http.put<PhysicalResourceDto>(`${this.config.rootUrl}/api/PhysicalResource/${params.code}`, params.body);
	}

	changePhysicalResourceStatus(params: { code: string; newStatus: string; reason?: string }): Observable<void> {
		let httpParams = new HttpParams().set('newStatus', params.newStatus);
		if (params.reason) httpParams = httpParams.set('reason', params.reason);
		return this.http.patch<void>(`${this.config.rootUrl}/api/PhysicalResource/${params.code}/status`, null, { params: httpParams });
	}

	getStatusHistory(code: string): Observable<any[]> {
		return this.http.get<any[]>(`${this.config.rootUrl}/api/PhysicalResource/${code}/history`);
	}
}
