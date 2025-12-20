/**
 * Audit Log Entity
 * 
 * Represents an audit log entry for tracking all access attempts and system actions.
 * Complies with GDPR Article 32 (Security of Processing) requirements.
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
export enum AuditEventType {
  LOGIN_SUCCESS = 'login_success',
  LOGIN_FAILURE = 'login_failure',
  LOGOUT = 'logout',
  ACCESS_ATTEMPT = 'access_attempt',
  ACCESS_DENIED = 'access_denied',
  DATA_MODIFICATION = 'data_modification',
  PERMISSION_CHANGE = 'permission_change',
  RESOURCE_CREATED = 'resource_created',
  RESOURCE_UPDATED = 'resource_updated',
  RESOURCE_DELETED = 'resource_deleted',
  SECURITY_EVENT = 'security_event',
}

/**
 * Audit Log creation data
 */
export interface CreateAuditLogData {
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
}
