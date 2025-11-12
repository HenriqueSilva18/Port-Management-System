import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiConfiguration } from '../../api/api-configuration';
import { QualificationDto } from '../../api/models/qualification-dto';

@Injectable({ providedIn: 'root' })
export class QualificationsService {
	private readonly http = inject(HttpClient);
	private readonly config = inject(ApiConfiguration);

	getQualifications(params: { code?: string; name?: string }): Observable<QualificationDto[]> {
		let httpParams = new HttpParams();
		if (params.code) httpParams = httpParams.set('code', params.code);
		if (params.name) httpParams = httpParams.set('name', params.name);
		return this.http.get<QualificationDto[]>(`${this.config.rootUrl}/api/Qualification`, { params: httpParams });
	}

	createQualification(params: { body: any }): Observable<QualificationDto> {
		return this.http.post<QualificationDto>(`${this.config.rootUrl}/api/Qualification`, params.body);
	}

	updateQualification(params: { code: string; body: any }): Observable<QualificationDto> {
		return this.http.put<QualificationDto>(`${this.config.rootUrl}/api/Qualification/${params.code}`, params.body);
	}

	deleteQualification(params: { code: string }): Observable<void> {
		return this.http.delete<void>(`${this.config.rootUrl}/api/Qualification/${params.code}`);
	}
}
