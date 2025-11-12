import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiConfiguration } from '../../api/api-configuration';
import { OrganizationDto } from '../../api/models/organization-dto';

@Injectable({ providedIn: 'root' })
export class OrganizationsService {
	private readonly http = inject(HttpClient);
	private readonly config = inject(ApiConfiguration);

	getAllOrganizations(): Observable<OrganizationDto[]> {
		return this.http.get<OrganizationDto[]>(`${this.config.rootUrl}/api/Organization`);
	}

	getOrganizationById(params: { id: string }): Observable<OrganizationDto> {
		return this.http.get<OrganizationDto>(`${this.config.rootUrl}/api/Organization/${params.id}`);
	}

	createOrganization(params: { body: OrganizationDto }): Observable<OrganizationDto> {
		return this.http.post<OrganizationDto>(`${this.config.rootUrl}/api/Organization`, params.body);
	}

	updateOrganization(params: { id: string; body: OrganizationDto }): Observable<void> {
		return this.http.put<void>(`${this.config.rootUrl}/api/Organization/${params.id}`, params.body);
	}

	getOrganizationByTaxNumber(taxNumber: string): Observable<OrganizationDto> {
		return this.http.get<OrganizationDto>(`${this.config.rootUrl}/api/Organization/tax/${taxNumber}`);
	}
}
