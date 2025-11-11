import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, switchMap, catchError } from 'rxjs/operators';
import { forkJoin, of } from 'rxjs';
import { ApiConfiguration } from '../../../api/api-configuration';
import { apiVisualizationPortLayout3DGet$Json } from '../../../api/functions';
import { apiNotificationGet$Json } from '../../../api/fn/notification/api-notification-get-json';
import { apiVesselRecordImoGet$Json } from '../../../api/fn/vessel-record/api-vessel-record-imo-get-json';
import { PortLayout3DDto, NotificationDto, VesselRecordDto } from '../../../api/models';
import { VesselVisitDto, TextureConfigDto } from '../models';

@Injectable({ providedIn: 'root' })
export class VisualizationApiService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(ApiConfiguration);

  /**
   * Fetches the 3D port layout data from the backend
   */
  getPortLayout3D(): Observable<PortLayout3DDto> {
    return apiVisualizationPortLayout3DGet$Json(this.http, this.config.rootUrl).pipe(
      map(response => response.body)
    );
  }

  /**
   * Fetches approved vessel visits from notifications
   * Filters notifications by 'Approved' status and enriches with vessel details
   */
  getApprovedVesselVisits(): Observable<VesselVisitDto[]> {
    return apiNotificationGet$Json(this.http, this.config.rootUrl).pipe(
      map(response => response.body),
      map(notifications => {
        // Filter for approved notifications (status = 2)
        return notifications.filter(n => n.status === 2 && n.assignedDock && n.vesselIMO);
      }),
      switchMap(approvedNotifications => {
        if (approvedNotifications.length === 0) {
          return of([]);
        }

        // Fetch vessel details for each approved notification
        const vesselRequests = approvedNotifications.map(notification =>
          apiVesselRecordImoGet$Json(this.http, this.config.rootUrl, { imo: notification.vesselIMO! }).pipe(
            map(vesselResponse => vesselResponse.body),
            map(vessel => this.mapToVesselVisit(notification, vessel))
          )
        );

        return forkJoin(vesselRequests);
      })
    );
  }

  /**
   * Maps NotificationDto and VesselRecordDto to VesselVisitDto
   */
  private mapToVesselVisit(notification: NotificationDto, vessel: VesselRecordDto | null): VesselVisitDto {
    return {
      notificationId: notification.id!,
      vesselIMO: notification.vesselIMO!,
      vesselName: vessel?.name || undefined,
      vesselTypeName: vessel?.vesselTypeName || undefined,
      assignedDock: notification.assignedDock!,
      expectedArrival: notification.expectedArrival!,
      expectedDeparture: notification.expectedDeparture!,
      cargoType: notification.cargoType?.toString(),
      cargoVolume: notification.cargoVolume
    };
  }

  /**
   * Fetches texture configurations from the backend
   * Returns a map of object identifiers to texture configurations
   */
  getTextureConfigurations(): Observable<Map<string, TextureConfigDto>> {
    const url = `${this.config.rootUrl}/api/Visualization/TextureConfigurations`;
    
    return this.http.get<TextureConfigDto[]>(url).pipe(
      map(configs => {
        // Create a map for easy lookup by object type and optional ID
        const configMap = new Map<string, TextureConfigDto>();
        
        configs.forEach(config => {
          // Create a key: "objectType" or "objectType:objectId"
          const key = config.objectId 
            ? `${config.objectType}:${config.objectId}`
            : config.objectType;
          
          configMap.set(key, config);
        });
        
        return configMap;
      }),
      catchError(error => {
        console.error('Failed to load texture configurations:', error);
        // Return empty map on error to allow graceful degradation
        return of(new Map<string, TextureConfigDto>());
      })
    );
  }
}
