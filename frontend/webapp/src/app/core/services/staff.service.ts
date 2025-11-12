import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiConfiguration } from '../../api/api-configuration';
import { StaffMemberDto } from '../../api/models/staff-member-dto';

@Injectable({ providedIn: 'root' })
export class StaffService {
	private readonly http = inject(HttpClient);
	private readonly config = inject(ApiConfiguration);

	getStaffMembers(params: { number?: string; name?: string; status?: string }): Observable<StaffMemberDto[]> {
		let httpParams = new HttpParams();
		if (params.number) httpParams = httpParams.set('number', params.number);
		if (params.name) httpParams = httpParams.set('name', params.name);
		if (params.status) httpParams = httpParams.set('status', params.status);
		return this.http.get<StaffMemberDto[]>(`${this.config.rootUrl}/api/StaffMember`, { params: httpParams });
	}

	getStaffMemberByNumber(params: { mecanographicNumber: string }): Observable<StaffMemberDto> {
		return this.http.get<StaffMemberDto>(`${this.config.rootUrl}/api/StaffMember/${params.mecanographicNumber}`);
	}

	createStaffMember(params: { body: StaffMemberDto }): Observable<StaffMemberDto> {
		return this.http.post<StaffMemberDto>(`${this.config.rootUrl}/api/StaffMember`, params.body);
	}

	updateStaffMember(params: { mecanographicNumber: string; body: StaffMemberDto }): Observable<StaffMemberDto> {
		return this.http.put<StaffMemberDto>(`${this.config.rootUrl}/api/StaffMember/${params.mecanographicNumber}`, params.body);
	}

	deleteStaffMember(params: { mecanographicNumber: string }): Observable<void> {
		return this.http.delete<void>(`${this.config.rootUrl}/api/StaffMember/${params.mecanographicNumber}`);
	}

	addQualificationToStaffMember(params: { mecanographicNumber: string; qualificationCode: string }): Observable<StaffMemberDto> {
		return this.http.put<StaffMemberDto>(`${this.config.rootUrl}/api/StaffMember/${params.mecanographicNumber}/qualification/${params.qualificationCode}`, null);
	}

	removeQualificationFromStaffMember(params: { mecanographicNumber: string; qualificationCode: string }): Observable<StaffMemberDto> {
		return this.http.delete<StaffMemberDto>(`${this.config.rootUrl}/api/StaffMember/${params.mecanographicNumber}/qualification/${params.qualificationCode}`);
	}
}
