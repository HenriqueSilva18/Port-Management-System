import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { VesselTypeDto } from '../api/models/vessel-type-dto';
import { UpdateVesselTypeDto } from '../api/models/update-vessel-type-dto';
import { ApiConfiguration } from '../api/api-configuration';

import {
	apiVesselTypeSearchGet$Json,
	ApiVesselTypeSearchGet$Json$Params
} from '../api/fn/vessel-type/api-vessel-type-search-get-json';
import {
	apiVesselTypePost$Json,
	ApiVesselTypePost$Json$Params
} from '../api/fn/vessel-type/api-vessel-type-post-json';
import {
	apiVesselTypeNamePut$Json,
	ApiVesselTypeNamePut$Json$Params
} from '../api/fn/vessel-type/api-vessel-type-name-put-json';
import {
	apiVesselTypeNameGet$Json,
	ApiVesselTypeNameGet$Json$Params
} from '../api/fn/vessel-type/api-vessel-type-name-get-json';
import {
	apiOrganizationGet$Json,
	ApiOrganizationGet$Json$Params
} from '../api/fn/organization/api-organization-get-json';
import {
	apiOrganizationPost$Json,
	ApiOrganizationPost$Json$Params
} from '../api/fn/organization/api-organization-post-json';
import {
	apiOrganizationIdPut,
	ApiOrganizationIdPut$Params
} from '../api/fn/organization/api-organization-id-put';
import {
	apiOrganizationIdGet$Json,
	ApiOrganizationIdGet$Json$Params
} from '../api/fn/organization/api-organization-id-get-json';
import { OrganizationDto } from '../api/models/organization-dto';
import { QualificationDto } from '../api/models/qualification-dto';
import { PhysicalResourceDto } from '../api/models/physical-resource-dto';
import { StaffMemberDto } from '../api/models/staff-member-dto';
import { VesselRecordDto } from '../api/models/vessel-record-dto';
import { ManifestDto } from '../api/models/manifest-dto';


@Injectable({ providedIn: 'root' })
export class ApiService {
	private readonly http = inject(HttpClient);
	private readonly config = inject(ApiConfiguration);

	searchVesselTypes(params: ApiVesselTypeSearchGet$Json$Params): Observable<VesselTypeDto[]> {
		return apiVesselTypeSearchGet$Json(this.http, this.config.rootUrl, params)
			.pipe(
				map(response => response.body)
			);
	}

	createVesselType(params: ApiVesselTypePost$Json$Params): Observable<VesselTypeDto> {
		return apiVesselTypePost$Json(this.http, this.config.rootUrl, params)
			.pipe(
				map(response => response.body)
			);
	}

	updateVesselType(params: ApiVesselTypeNamePut$Json$Params): Observable<VesselTypeDto> {
		return apiVesselTypeNamePut$Json(this.http, this.config.rootUrl, params)
			.pipe(
				map(response => response.body)
			);
	}

	getVesselTypeByName(params: ApiVesselTypeNameGet$Json$Params): Observable<VesselTypeDto> {
		return apiVesselTypeNameGet$Json(this.http, this.config.rootUrl, params)
			.pipe(
				map(response => response.body)
			);
	}

	// Organization methods
	getAllOrganizations(params?: ApiOrganizationGet$Json$Params): Observable<OrganizationDto[]> {
		return apiOrganizationGet$Json(this.http, this.config.rootUrl, params)
			.pipe(
				map(response => response.body ?? [])
			);
	}

	createOrganization(params: ApiOrganizationPost$Json$Params): Observable<OrganizationDto> {
		return apiOrganizationPost$Json(this.http, this.config.rootUrl, params)
			.pipe(
				map(response => response.body)
			);
	}

	updateOrganization(params: ApiOrganizationIdPut$Params): Observable<void> {
		return apiOrganizationIdPut(this.http, this.config.rootUrl, params)
			.pipe(
				map(() => undefined)
			);
	}

	getOrganizationById(params: ApiOrganizationIdGet$Json$Params): Observable<OrganizationDto> {
		return apiOrganizationIdGet$Json(this.http, this.config.rootUrl, params)
			.pipe(
				map(response => response.body)
			);
	}

	// Storage Area methods - using HttpClient directly for JSON responses
	getAllStorageAreas(): Observable<any[]> {
		return this.http.get<any[]>(`${this.config.rootUrl}/StorageArea`);
	}

	getStorageAreaById(id: string): Observable<any> {
		return this.http.get<any>(`${this.config.rootUrl}/StorageArea/${id}`);
	}

	createStorageArea(body: any): Observable<any> {
		return this.http.post<any>(`${this.config.rootUrl}/StorageArea`, body);
	}

	updateStorageArea(id: string, body: any): Observable<any> {
		return this.http.put<any>(`${this.config.rootUrl}/StorageArea/${id}`, body);
	}

	// Qualification methods
	getQualifications(params?: { code?: string; name?: string }): Observable<QualificationDto[]> {
		const queryParams = new URLSearchParams();
		if (params?.code) queryParams.append('code', params.code);
		if (params?.name) queryParams.append('name', params.name);
		const query = queryParams.toString();
		return this.http.get<QualificationDto[]>(`${this.config.rootUrl}/Qualification${query ? '?' + query : ''}`);
	}

	createQualification(body: any): Observable<QualificationDto> {
		return this.http.post<QualificationDto>(`${this.config.rootUrl}/Qualification`, body);
	}

	updateQualification(code: string, body: any): Observable<QualificationDto> {
		return this.http.put<QualificationDto>(`${this.config.rootUrl}/Qualification/${code}`, body);
	}

	// Physical Resource methods
	searchPhysicalResources(params?: { code?: string; description?: string; type?: string; status?: string }): Observable<PhysicalResourceDto[]> {
		return this.http.get<PhysicalResourceDto[]>(`${this.config.rootUrl}/PhysicalResource`, { params: params as any });
	}

	createPhysicalResource(body: any): Observable<PhysicalResourceDto> {
		return this.http.post<PhysicalResourceDto>(`${this.config.rootUrl}/PhysicalResource`, body);
	}

	updatePhysicalResource(code: string, body: any): Observable<PhysicalResourceDto> {
		return this.http.put<PhysicalResourceDto>(`${this.config.rootUrl}/PhysicalResource/${code}`, body);
	}

	getPhysicalResourceByCode(code: string): Observable<PhysicalResourceDto> {
		return this.http.get<PhysicalResourceDto>(`${this.config.rootUrl}/PhysicalResource`, { params: { code } });
	}

	// Staff Member methods
	getStaffMembers(params?: { number?: string; name?: string; status?: string }): Observable<StaffMemberDto[]> {
		const queryParams = new URLSearchParams();
		if (params?.number) queryParams.append('number', params.number);
		if (params?.name) queryParams.append('name', params.name);
		if (params?.status) queryParams.append('status', params.status);
		const query = queryParams.toString();
		return this.http.get<StaffMemberDto[]>(`${this.config.rootUrl}/StaffMember${query ? '?' + query : ''}`);
	}

	getStaffMemberByNumber(number: string): Observable<StaffMemberDto> {
		return this.http.get<StaffMemberDto>(`${this.config.rootUrl}/StaffMember/${number}`);
	}

	createStaffMember(body: any): Observable<StaffMemberDto> {
		return this.http.post<StaffMemberDto>(`${this.config.rootUrl}/StaffMember`, body);
	}

	updateStaffMember(number: string, body: any): Observable<StaffMemberDto> {
		return this.http.put<StaffMemberDto>(`${this.config.rootUrl}/StaffMember/${number}`, body);
	}

	// Vessel Record methods
	getVesselRecords(): Observable<VesselRecordDto[]> {
		return this.http.get<VesselRecordDto[]>(`${this.config.rootUrl}/VesselRecord`);
	}

	getVesselRecordByImo(imo: string): Observable<VesselRecordDto> {
		return this.http.get<VesselRecordDto>(`${this.config.rootUrl}/VesselRecord/${imo}`);
	}

	searchVesselRecordsByImo(imo?: string): Observable<VesselRecordDto[]> {
		if (imo) {
			return this.http.get<VesselRecordDto[]>(`${this.config.rootUrl}/VesselRecord/search/imo`, { params: { imo } });
		}
		return this.http.get<VesselRecordDto[]>(`${this.config.rootUrl}/VesselRecord/search/imo`);
	}

	searchVesselRecordsByName(name?: string): Observable<VesselRecordDto[]> {
		if (name) {
			return this.http.get<VesselRecordDto[]>(`${this.config.rootUrl}/VesselRecord/search/name`, { params: { name } });
		}
		return this.http.get<VesselRecordDto[]>(`${this.config.rootUrl}/VesselRecord/search/name`);
	}

	searchVesselRecordsByOperator(operator?: string): Observable<VesselRecordDto[]> {
		if (operator) {
			return this.http.get<VesselRecordDto[]>(`${this.config.rootUrl}/VesselRecord/search/operator`, { params: { op: operator } });
		}
		return this.http.get<VesselRecordDto[]>(`${this.config.rootUrl}/VesselRecord/search/operator`);
	}

	createVesselRecord(body: any): Observable<VesselRecordDto> {
		return this.http.post<VesselRecordDto>(`${this.config.rootUrl}/VesselRecord`, body);
	}

	updateVesselRecord(imo: string, body: any): Observable<VesselRecordDto> {
		return this.http.put<VesselRecordDto>(`${this.config.rootUrl}/VesselRecord/${imo}`, body);
	}

	// Manifest methods
	getAllManifests(): Observable<ManifestDto[]> {
		return this.http.get<ManifestDto[]>(`${this.config.rootUrl}/Manifest`);
	}

	getManifestById(id: string): Observable<ManifestDto> {
		return this.http.get<ManifestDto>(`${this.config.rootUrl}/Manifest/${id}`);
	}

	getManifestsByNotificationId(notificationId: string): Observable<ManifestDto[]> {
		return this.http.get<ManifestDto[]>(`${this.config.rootUrl}/Manifest/notification/${notificationId}`);
	}

	createManifest(body: any): Observable<ManifestDto> {
		return this.http.post<ManifestDto>(`${this.config.rootUrl}/Manifest`, body);
	}

	addManifestEntry(manifestId: string, body: any): Observable<ManifestDto> {
		return this.http.post<ManifestDto>(`${this.config.rootUrl}/Manifest/${manifestId}/entries`, body);
	}

	// Dock methods
	getAllDocks(): Observable<any[]> {
		return this.http.get<any[]>(`${this.config.rootUrl}/Dock`);
	}

	getDockById(id: string): Observable<any> {
		return this.http.get<any>(`${this.config.rootUrl}/Dock/${id}`);
	}

	searchDocks(params?: { nameFilter?: string; locationFilter?: string; vesselTypeName?: string }): Observable<any[]> {
		return this.http.get<any[]>(`${this.config.rootUrl}/Dock/search`, { params: params as any });
	}

	createDock(body: any): Observable<any> {
		return this.http.post<any>(`${this.config.rootUrl}/Dock`, body);
	}

	updateDock(id: string, body: any): Observable<any> {
		return this.http.put<any>(`${this.config.rootUrl}/Dock/${id}`, body);
	}

	// VisitNotification methods
	getAllNotifications(): Observable<any[]> {
		return this.http.get<any[]>(`${this.config.rootUrl}/Notification`);
	}

	getNotificationById(id: string): Observable<any> {
		return this.http.get<any>(`${this.config.rootUrl}/Notification/${id}`);
	}

	searchNotifications(params?: { representativeId?: string; organizationId?: string; vesselIMO?: string; status?: string; startDate?: string; endDate?: string }): Observable<any[]> {
		return this.http.get<any[]>(`${this.config.rootUrl}/Notification/search`, { params: params as any });
	}

	createNotification(body: any): Observable<any> {
		return this.http.post<any>(`${this.config.rootUrl}/Notification`, body);
	}

	updateNotification(id: string, body: any): Observable<any> {
		return this.http.patch<any>(`${this.config.rootUrl}/Notification/${id}`, body);
	}

	submitNotification(id: string): Observable<any> {
		return this.http.patch<any>(`${this.config.rootUrl}/Notification/${id}/submit`, {});
	}

	withdrawNotification(id: string): Observable<any> {
		return this.http.patch<any>(`${this.config.rootUrl}/Notification/${id}/withdraw`, {});
	}

	approveNotification(id: string, officerId: string, assignedDockId: string): Observable<any> {
		return this.http.patch<any>(`${this.config.rootUrl}/Notification/${id}/approve`, { officerId, assignedDockId });
	}

	rejectNotification(id: string, officerId: string, reason: string): Observable<any> {
		return this.http.patch<any>(`${this.config.rootUrl}/Notification/${id}/reject`, { officerId, reason });
	}
}
