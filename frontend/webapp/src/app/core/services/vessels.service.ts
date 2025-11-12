import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiConfiguration } from '../../api/api-configuration';

@Injectable({ providedIn: 'root' })
export class VesselsService {
	private readonly http = inject(HttpClient);
	private readonly config = inject(ApiConfiguration);

	getVesselRecords(): Observable<any[]> {
		return this.http.get<any[]>(`${this.config.rootUrl}/api/VesselRecord`);
	}

	getVesselRecordByImo(imo: string): Observable<any> {
		return this.http.get<any>(`${this.config.rootUrl}/api/VesselRecord/${imo}`);
	}

	searchVesselRecordsByImo(imo: string): Observable<any[]> {
		let httpParams = new HttpParams().set('imo', imo);
		return this.http.get<any[]>(`${this.config.rootUrl}/api/VesselRecord/search/imo`, { params: httpParams });
	}

	searchVesselRecordsByName(name: string): Observable<any[]> {
		let httpParams = new HttpParams().set('name', name);
		return this.http.get<any[]>(`${this.config.rootUrl}/api/VesselRecord/search/name`, { params: httpParams });
	}

	searchVesselRecordsByOperator(operator: string): Observable<any[]> {
		let httpParams = new HttpParams().set('op', operator);
		return this.http.get<any[]>(`${this.config.rootUrl}/api/VesselRecord/search/operator`, { params: httpParams });
	}

	createVesselRecord(body: any): Observable<any> {
		return this.http.post<any>(`${this.config.rootUrl}/api/VesselRecord`, body);
	}

	updateVesselRecord(imo: string, body: any): Observable<any> {
		return this.http.put<any>(`${this.config.rootUrl}/api/VesselRecord/${imo}`, body);
	}
}
