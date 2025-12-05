import { Injectable } from '@angular/core';
import { Observable, interval, BehaviorSubject } from 'rxjs';
import { switchMap, map, catchError } from 'rxjs/operators';
import { NotificationService } from '../../../core/services/notification.service';
import { NotificationDto } from '../../../api/models';
import { VesselOperationalStatus } from '../models/vessel-status.enum';

/**
 * Vessel status information
 */
export interface VesselStatusInfo {
  notificationId: string;
  vesselIMO: string;
  status: VesselOperationalStatus;
  lastUpdated: Date;
}

/**
 * Service to manage and poll vessel operational status
 * Implements real-time status updates via polling
 */
@Injectable({
  providedIn: 'root'
})
export class VesselStatusService {
  private readonly POLL_INTERVAL = 5000; // 5 seconds
  private statusCache = new Map<string, VesselStatusInfo>();
  private statusSubject = new BehaviorSubject<Map<string, VesselStatusInfo>>(new Map());

  public status$ = this.statusSubject.asObservable();

  constructor(private notificationService: NotificationService) {}

  /**
   * Start polling for vessel status updates
   */
  startPolling(): Observable<Map<string, VesselStatusInfo>> {
    return interval(this.POLL_INTERVAL).pipe(
      switchMap(() => this.fetchVesselStatuses()),
      map(statuses => {
        this.updateStatusCache(statuses);
        return this.statusCache;
      }),
      catchError(error => {
        console.error('Error polling vessel statuses:', error);
        return [this.statusCache];
      })
    );
  }

  /**
   * Fetch current vessel statuses from backend
   */
  private fetchVesselStatuses(): Observable<VesselStatusInfo[]> {
    return this.notificationService.searchNotifications({ status: 1 }).pipe(
      map((notifications: NotificationDto[]) => {
        return notifications
          .filter(n => n.id && n.vesselIMO)
          .map(n => this.mapNotificationToStatus(n));
      })
    );
  }

  /**
   * Map notification data to vessel status
   */
  private mapNotificationToStatus(notification: NotificationDto): VesselStatusInfo {
    const now = new Date();
    const arrivalTime = notification.expectedArrival ? new Date(notification.expectedArrival) : null;
    const departureTime = notification.expectedDeparture ? new Date(notification.expectedDeparture) : null;

    let status: VesselOperationalStatus;

    // Determine status based on timestamps and dock assignment
    if (arrivalTime && now < arrivalTime) {
      status = VesselOperationalStatus.ARRIVING;
    } else if (departureTime && now >= departureTime) {
      status = VesselOperationalStatus.DEPARTING;
    } else if (notification.assignedDock) {
      // If vessel has a dock and is between arrival and departure
      // Determine if loading or unloading based on cargo operations
      // For now, we'll use a simple heuristic:
      // - First half of stay: UNLOADING
      // - Second half of stay: LOADING
      if (arrivalTime && departureTime) {
        const totalStay = departureTime.getTime() - arrivalTime.getTime();
        const elapsed = now.getTime() - arrivalTime.getTime();
        const progress = elapsed / totalStay;

        if (progress < 0.1) {
          status = VesselOperationalStatus.DOCKED;
        } else if (progress < 0.5) {
          status = VesselOperationalStatus.UNLOADING;
        } else if (progress < 0.9) {
          status = VesselOperationalStatus.LOADING;
        } else {
          status = VesselOperationalStatus.DOCKED;
        }
      } else {
        status = VesselOperationalStatus.DOCKED;
      }
    } else {
      // No dock assigned - waiting
      status = VesselOperationalStatus.WAITING;
    }

    return {
      notificationId: notification.id!,
      vesselIMO: notification.vesselIMO!,
      status,
      lastUpdated: now
    };
  }

  /**
   * Update the status cache
   */
  private updateStatusCache(statuses: VesselStatusInfo[]): void {
    statuses.forEach(status => {
      this.statusCache.set(status.notificationId, status);
    });
    this.statusSubject.next(new Map(this.statusCache));
  }

  /**
   * Get status for a specific vessel
   */
  getVesselStatus(notificationId: string): VesselStatusInfo | undefined {
    return this.statusCache.get(notificationId);
  }

  /**
   * Clear the status cache
   */
  clearCache(): void {
    this.statusCache.clear();
    this.statusSubject.next(new Map());
  }
}
