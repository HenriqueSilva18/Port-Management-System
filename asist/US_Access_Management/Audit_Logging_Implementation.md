# Audit Logging Implementation
## Sub-issue #577 - Port Logistics Management System

**Date:** December 5, 2025  
**Status:** ⏳ Pending Implementation

---

## 🎯 Objective

Implement comprehensive audit logging to record all access attempts (successful and failed) with required metadata for security monitoring and compliance.

---

## 📋 Logging Requirements

### What to Log

| Event Type | Log Level | Required Fields |
|------------|-----------|-----------------|
| **Successful Login** | INFO | user_id, username, timestamp, ip_address, user_agent |
| **Failed Login** | WARN | username_attempted, timestamp, ip_address, failure_reason |
| **Resource Access** | INFO | user_id, resource_type, resource_id, action, timestamp |
| **Access Denied** | WARN | user_id, resource_type, resource_id, action, reason, timestamp |
| **Data Modification** | INFO | user_id, resource_type, resource_id, action, old_value, new_value, timestamp |
| **Permission Change** | WARN | admin_id, target_user_id, permission_changed, timestamp |
| **Logout** | INFO | user_id, timestamp, session_duration |

### Log Format (JSON)

```json
{
  "timestamp": "2025-12-05T14:30:00.000Z",
  "event_type": "access_attempt",
  "user_id": "user_12345",
  "username": "john.doe@example.com",
  "role": "logistics_operator",
  "action": "read",
  "resource_type": "vessel_visit_notification",
  "resource_id": "vvn_67890",
  "result": "success",
  "ip_address": "192.168.1.100",
  "user_agent": "Mozilla/5.0...",
  "session_id": "sess_abc123",
  "request_id": "req_xyz789"
}
```

---

## 🔧 Implementation

### Database Schema

```sql
CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    event_type VARCHAR(50) NOT NULL,
    user_id VARCHAR(100),
    username VARCHAR(255),
    role VARCHAR(50),
    action VARCHAR(50) NOT NULL,
    resource_type VARCHAR(100),
    resource_id VARCHAR(100),
    result VARCHAR(20) NOT NULL, -- 'success' or 'failure'
    failure_reason TEXT,
    ip_address INET,
    user_agent TEXT,
    session_id VARCHAR(100),
    request_id VARCHAR(100),
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_event_type ON audit_logs(event_type);
CREATE INDEX idx_audit_logs_result ON audit_logs(result);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);

-- Retention policy (keep logs for 365 days)
CREATE OR REPLACE FUNCTION delete_old_audit_logs()
RETURNS void AS $$
BEGIN
    DELETE FROM audit_logs
    WHERE timestamp < NOW() - INTERVAL '365 days';
END;
$$ LANGUAGE plpgsql;
```

### Logging Middleware (Node.js/Express)

```javascript
// audit-logger.js

const auditLog = async (req, res, next) => {
  const startTime = Date.now();
  
  // Capture response
  const originalSend = res.send;
  res.send = function(data) {
    res.send = originalSend;
    
    // Log the access attempt
    logAccessAttempt({
      timestamp: new Date().toISOString(),
      event_type: 'access_attempt',
      user_id: req.user?.id,
      username: req.user?.email,
      role: req.user?.role,
      action: req.method,
      resource_type: extractResourceType(req.path),
      resource_id: req.params.id,
      result: res.statusCode < 400 ? 'success' : 'failure',
      failure_reason: res.statusCode >= 400 ? data.error : null,
      ip_address: req.ip,
      user_agent: req.get('user-agent'),
      session_id: req.sessionID,
      request_id: req.id,
      response_time_ms: Date.now() - startTime,
      metadata: {
        method: req.method,
        path: req.path,
        query: req.query,
        status_code: res.statusCode
      }
    });
    
    return originalSend.call(this, data);
  };
  
  next();
};

const logAccessAttempt = async (logEntry) => {
  try {
    await db.query(`
      INSERT INTO audit_logs (
        timestamp, event_type, user_id, username, role,
        action, resource_type, resource_id, result, failure_reason,
        ip_address, user_agent, session_id, request_id, metadata
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
    `, [
      logEntry.timestamp,
      logEntry.event_type,
      logEntry.user_id,
      logEntry.username,
      logEntry.role,
      logEntry.action,
      logEntry.resource_type,
      logEntry.resource_id,
      logEntry.result,
      logEntry.failure_reason,
      logEntry.ip_address,
      logEntry.user_agent,
      logEntry.session_id,
      logEntry.request_id,
      JSON.stringify(logEntry.metadata)
    ]);
  } catch (error) {
    console.error('Failed to write audit log:', error);
    // Don't fail the request if logging fails
  }
};

module.exports = { auditLog, logAccessAttempt };
```

### Authentication Logging

```javascript
// auth-logger.js

const logLoginAttempt = async (username, success, reason = null, req) => {
  await logAccessAttempt({
    timestamp: new Date().toISOString(),
    event_type: success ? 'login_success' : 'login_failure',
    user_id: success ? req.user?.id : null,
    username: username,
    role: success ? req.user?.role : null,
    action: 'login',
    resource_type: 'authentication',
    resource_id: null,
    result: success ? 'success' : 'failure',
    failure_reason: reason,
    ip_address: req.ip,
    user_agent: req.get('user-agent'),
    session_id: req.sessionID,
    request_id: req.id
  });
};

const logLogout = async (req) => {
  const sessionDuration = req.session?.loginTime 
    ? Date.now() - req.session.loginTime 
    : null;
    
  await logAccessAttempt({
    timestamp: new Date().toISOString(),
    event_type: 'logout',
    user_id: req.user?.id,
    username: req.user?.email,
    role: req.user?.role,
    action: 'logout',
    resource_type: 'authentication',
    resource_id: null,
    result: 'success',
    ip_address: req.ip,
    user_agent: req.get('user-agent'),
    session_id: req.sessionID,
    request_id: req.id,
    metadata: {
      session_duration_ms: sessionDuration
    }
  });
};
```

---

## 🧪 Testing

### Test Cases

```javascript
// test-audit-logging.js

describe('Audit Logging', () => {
  it('should log successful login', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ username: 'test@example.com', password: 'password123' });
    
    expect(response.status).toBe(200);
    
    const log = await db.query(
      'SELECT * FROM audit_logs WHERE event_type = $1 AND username = $2 ORDER BY timestamp DESC LIMIT 1',
      ['login_success', 'test@example.com']
    );
    
    expect(log.rows[0]).toBeDefined();
    expect(log.rows[0].result).toBe('success');
  });
  
  it('should log failed login', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ username: 'test@example.com', password: 'wrongpassword' });
    
    expect(response.status).toBe(401);
    
    const log = await db.query(
      'SELECT * FROM audit_logs WHERE event_type = $1 AND username = $2 ORDER BY timestamp DESC LIMIT 1',
      ['login_failure', 'test@example.com']
    );
    
    expect(log.rows[0]).toBeDefined();
    expect(log.rows[0].result).toBe('failure');
    expect(log.rows[0].failure_reason).toContain('Invalid credentials');
  });
  
  it('should log resource access', async () => {
    const response = await request(app)
      .get('/api/vvn/123')
      .set('Authorization', `Bearer ${validToken}`);
    
    expect(response.status).toBe(200);
    
    const log = await db.query(
      'SELECT * FROM audit_logs WHERE resource_type = $1 AND resource_id = $2 ORDER BY timestamp DESC LIMIT 1',
      ['vessel_visit_notification', '123']
    );
    
    expect(log.rows[0]).toBeDefined();
    expect(log.rows[0].action).toBe('GET');
    expect(log.rows[0].result).toBe('success');
  });
  
  it('should log access denied', async () => {
    const response = await request(app)
      .post('/api/vvn/123/approve')
      .set('Authorization', `Bearer ${logisticsToken}`); // No permission
    
    expect(response.status).toBe(403);
    
    const log = await db.query(
      'SELECT * FROM audit_logs WHERE resource_id = $1 AND result = $2 ORDER BY timestamp DESC LIMIT 1',
      ['123', 'failure']
    );
    
    expect(log.rows[0]).toBeDefined();
    expect(log.rows[0].failure_reason).toContain('Forbidden');
  });
});
```

---

## 📊 Log Analysis Queries

### Failed Login Attempts

```sql
-- Find users with multiple failed login attempts
SELECT username, COUNT(*) as failed_attempts, MAX(timestamp) as last_attempt
FROM audit_logs
WHERE event_type = 'login_failure'
  AND timestamp > NOW() - INTERVAL '1 hour'
GROUP BY username
HAVING COUNT(*) >= 3
ORDER BY failed_attempts DESC;
```

### Access Denied Events

```sql
-- Find resources with most access denials
SELECT resource_type, resource_id, COUNT(*) as denial_count
FROM audit_logs
WHERE result = 'failure'
  AND failure_reason LIKE '%Forbidden%'
  AND timestamp > NOW() - INTERVAL '24 hours'
GROUP BY resource_type, resource_id
ORDER BY denial_count DESC
LIMIT 10;
```

### User Activity

```sql
-- User activity summary
SELECT 
  user_id,
  username,
  COUNT(*) as total_actions,
  COUNT(CASE WHEN result = 'success' THEN 1 END) as successful,
  COUNT(CASE WHEN result = 'failure' THEN 1 END) as failed,
  MIN(timestamp) as first_action,
  MAX(timestamp) as last_action
FROM audit_logs
WHERE timestamp > NOW() - INTERVAL '24 hours'
GROUP BY user_id, username
ORDER BY total_actions DESC;
```

---

## ✅ Validation Checklist

- [ ] Database schema created
- [ ] Audit logging middleware implemented
- [ ] Authentication logging implemented
- [ ] All access attempts logged
- [ ] Failed attempts logged with reasons
- [ ] Required metadata included in logs
- [ ] Log retention policy configured
- [ ] Indexes created for performance
- [ ] Test cases passed
- [ ] Log analysis queries tested
- [ ] Monitoring and alerting configured

---

**Status:** ⏳ Pending Implementation  
**Last Updated:** December 5, 2025
