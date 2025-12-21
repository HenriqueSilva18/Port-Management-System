import { Injectable } from '@angular/core';
import { Observable, interval, BehaviorSubject } from 'rxjs';
import { switchMap, map, catchError } from 'rxjs/operators';
import { NotificationService } from '../../../core/services/notification.service';
import { NotificationDto } from '../../../api/models';
import { VesselOperationalStatus, VESSEL_STATUS_CONFIGS } from '../models/vessel-status.enum';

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

  constructor(private notificationService: NotificationService) { }

  /**
   * Start polling for vessel status updates
   * Returns an observable that immediately emits current cache and then updates periodically
   */
  startPolling(): Observable<Map<string, VesselStatusInfo>> {
    // Start interval but the actual data comes from the BehaviorSubject
    const pollingInterval = interval(this.POLL_INTERVAL).pipe(
      switchMap(() => this.fetchVesselStatuses()),
      catchError(error => {
        console.error('Error polling vessel statuses:', error);
        return [[]]; // Return empty array to keep stream alive
      })
    ).subscribe(statuses => {
      this.updateStatusCache(statuses);
    });

    // Also do one immediate fetch
    this.fetchVesselStatuses().subscribe(statuses => {
      this.updateStatusCache(statuses);
    });

    return this.status$;
  }

  /**
   * Fetch current vessel statuses from backend
   * We search for all notifications to find any relevant vessel in the harbor
   */
  private fetchVesselStatuses(): Observable<VesselStatusInfo[]> {
    return this.notificationService.searchNotifications({}).pipe(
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

    // Robust date parsing for formats like "10/11/2025, 14:00:00" or "11/10/25, 2:00 PM"
    const parseDate = (dateStr: any) => {
      if (!dateStr) return null;
      if (dateStr instanceof Date) return dateStr;

      const str = String(dateStr);
      if (str.includes('/')) {
        try {
          const parts = str.split(',');
          const dateParts = parts[0].trim().split('/');
          if (dateParts.length === 3) {
            let day = parseInt(dateParts[0]);
            let month = parseInt(dateParts[1]) - 1;
            let year = parseInt(dateParts[2]);

            // Handle 2-digit years
            if (year < 100) year += 2000;

            let hours = 0, minutes = 0, seconds = 0;
            if (parts[1]) {
              const timeStr = parts[1].trim().toLowerCase();
              const timeParts = timeStr.replace(/[ap]m/g, '').trim().split(':');
              hours = parseInt(timeParts[0]) || 0;
              minutes = parseInt(timeParts[1]) || 0;
              seconds = parseInt(timeParts[2]) || 0;

              if (timeStr.includes('pm') && hours < 12) hours += 12;
              if (timeStr.includes('am') && hours === 12) hours = 0;
            }

            const d = new Date(year, month, day, hours, minutes, seconds);
            if (!isNaN(d.getTime())) return d;
          }
        } catch (e) {
          console.warn(`Robust parse failed for: ${str}`, e);
        }
      }
      const attempt = new Date(str);
      return isNaN(attempt.getTime()) ? null : attempt;
    };

    const arrivalTime = parseDate(notification.expectedArrival);
    const departureTime = parseDate(notification.expectedDeparture);

    let status: VesselOperationalStatus;

    // Determine status based on timestamps and dock assignment
    if (arrivalTime && now < arrivalTime) {
      status = VesselOperationalStatus.ARRIVING;
    } else if (departureTime && now >= departureTime) {
      status = VesselOperationalStatus.DEPARTING;
    } else if (notification.assignedDock) {
      // If vessel has a dock and is between arrival and departure
      if (arrivalTime && departureTime) {
        const totalStay = departureTime.getTime() - arrivalTime.getTime();
        const elapsed = now.getTime() - arrivalTime.getTime();
        const progress = elapsed / totalStay;

        // Sequence: Waiting (0-10%) -> Unloading (10-40%) -> Waiting (40-90%) -> Loading (90-100%)
        if (progress < 0.1) {
          status = VesselOperationalStatus.WAITING;
        } else if (progress < 0.4) {
          status = VesselOperationalStatus.UNLOADING;
        } else if (progress < 0.9) {
          status = VesselOperationalStatus.WAITING;
        } else {
          status = VesselOperationalStatus.LOADING;
        }
      } else {
        status = VesselOperationalStatus.WAITING;
      }
    } else {
      // No dock assigned - waiting
      status = VesselOperationalStatus.WAITING;
    }

    console.log(`Vessel ${notification.id} status mapped to: ${status}. Arrival: ${arrivalTime}, Departure: ${departureTime}, Now: ${now}`);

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
