import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

/**
 * Audit Log model matching the backend AuditLog entity
 */
export interface AuditLog {
  id?: string;
  timestamp: Date;
  eventType: AuditEventType;
  userId?: string;
  username?: string;
  role?: string;
  action: string;
  resourceType?: string;
  resourceId?: string;
  result: 'success' | 'failure';
  failureReason?: string;
  ipAddress?: string;
  userAgent?: string;
  sessionId?: string;
  requestId?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
}

/**
 * Types of audit events
 */
export type AuditEventType =
  | 'login_success'
  | 'login_failure'
  | 'logout'
  | 'access_attempt'
  | 'access_denied'
  | 'data_modification'
  | 'permission_change'
  | 'resource_created'
  | 'resource_updated'
  | 'resource_deleted'
  | 'security_event';

/**
 * Response wrapper for audit log API
 */
export interface AuditLogResponse {
  success: boolean;
  data: AuditLog[];
  count: number;
  period?: string;
}

/**
 * Statistics response from the audit logs API
 */
export interface AuditLogStatistics {
  success: boolean;
  data: {
    total: number;
    byEventType: Record<string, number>;
    byResult: Record<string, number>;
    uniqueUsers: number;
  };
  period: string;
}

/**
 * Service for interacting with the Audit Logs API
 * 
 * Restricted to ADMIN and AUDITOR roles on the backend.
 */
@Injectable({
  providedIn: 'root'
})
export class AuditLogsService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.oemBackendUrl}/api/audit-logs`;

  /**
   * Get all audit logs (admin/auditor only)
   */
  getAllLogs(limit = 100, eventType?: AuditEventType): Observable<AuditLogResponse> {
    let params = new HttpParams().set('limit', limit.toString());
    if (eventType) {
      params = params.set('eventType', eventType);
    }
    return this.http.get<AuditLogResponse>(this.apiUrl, { params });
  }

  /**
   * Get audit logs for a specific user
   */
  getLogsByUserId(userId: string, limit = 100): Observable<AuditLogResponse> {
    const params = new HttpParams().set('limit', limit.toString());
    return this.http.get<AuditLogResponse>(`${this.apiUrl}/user/${userId}`, { params });
  }

  /**
   * Get failed access attempts within a time period
   */
  getFailedAttempts(hours = 24, limit = 100): Observable<AuditLogResponse> {
    const params = new HttpParams()
      .set('hours', hours.toString())
      .set('limit', limit.toString());
    return this.http.get<AuditLogResponse>(`${this.apiUrl}/failed`, { params });
  }

  /**
   * Get audit log statistics
   */
  getStatistics(hours = 24): Observable<AuditLogStatistics> {
    const params = new HttpParams().set('hours', hours.toString());
    return this.http.get<AuditLogStatistics>(`${this.apiUrl}/statistics`, { params });
  }

  /**
   * Get own audit logs (any authenticated user)
   */
  getOwnLogs(limit = 100): Observable<AuditLogResponse> {
    const params = new HttpParams().set('limit', limit.toString());
    return this.http.get<AuditLogResponse>(`${this.apiUrl}/me`, { params });
  }

  /**
   * Get VVE update logs
   */
  getVveUpdateLogs(limit = 100): Observable<VveUpdateLogResponse> {
    const params = new HttpParams().set('limit', limit.toString());
    return this.http.get<VveUpdateLogResponse>(`${this.apiUrl}/vve-updates`, { params });
  }
}

export interface VveUpdateLog {
  id: string;
  vveId: string;
  updateType: 'MANUAL' | 'AUTO' | 'SYNC';
  previousValues: Record<string, any>;
  newValues: Record<string, any>;
  dockDiscrepancy?: {
    plannedDockId: string;
    actualDockId: string;
    warning: boolean;
  };
  author: {
    id: string;
    username: string;
    role: string;
  };
  timestamp: Date;
}

export interface VveUpdateLogResponse {
  success: boolean;
  data: VveUpdateLog[];
  count: number;
}
