import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiConfiguration } from '../../api/api-configuration';
import { NoIdStorageAreaDto } from '../../api/models/no-id-storage-area-dto';

@Injectable({ providedIn: 'root' })
export class StorageAreasService {
	private readonly http = inject(HttpClient);
	private readonly config = inject(ApiConfiguration);

	getAllStorageAreas(): Observable<any[]> {
		return this.http.get<any[]>(`${this.config.rootUrl}/api/StorageArea`);
	}

	getStorageAreaById(params: { id: string }): Observable<any> {
		return this.http.get<any>(`${this.config.rootUrl}/api/StorageArea/${params.id}`);
	}

	createStorageArea(params: { body: NoIdStorageAreaDto }): Observable<any> {
		return this.http.post<any>(`${this.config.rootUrl}/api/StorageArea`, params.body);
	}

	updateStorageArea(params: { id: string; body: NoIdStorageAreaDto }): Observable<any> {
		return this.http.put<any>(`${this.config.rootUrl}/api/StorageArea/${params.id}`, params.body);
	}

	deleteStorageArea(params: { id: string }): Observable<void> {
		return this.http.delete<void>(`${this.config.rootUrl}/api/StorageArea/${params.id}`);
	}

	addServedDock(storageAreaId: string, dockId: string): Observable<any> {
		return this.http.post<any>(`${this.config.rootUrl}/api/StorageArea/${storageAreaId}/dock/${dockId}`, null);
	}

	removeServedDock(storageAreaId: string, dockId: string): Observable<any> {
		return this.http.delete<any>(`${this.config.rootUrl}/api/StorageArea/${storageAreaId}/dock/${dockId}`);
	}

	setDockDistance(storageAreaId: string, dockId: string, distance: number): Observable<any> {
		return this.http.put<any>(`${this.config.rootUrl}/api/StorageArea/${storageAreaId}/dock/${dockId}/distance`, { distance });
	}
}
