# Disaster Recovery Plan - Recovery Procedures
## Port Logistics Management System

**Document Version:** 1.0  
**Date:** December 5, 2025  
**Status:** Draft  
**Related MBCO:** [MBCO_proposal.md](../../docs/global_artifacts/MBCO_proposal.md)

---

## 1. Overview

This document defines the detailed recovery procedures to restore the Port Logistics Management System following a disaster or major system failure. These procedures are designed to meet the MBCO thresholds defined in Sprint B.

**Target Metrics:**
- **RTO (Recovery Time Objective):** ≤ 4 hours for critical services (P1)
- **RPO (Recovery Point Objective):** ≤ 15 minutes for transactional data
- **System Availability:** 99.5% annually

---

## 2. Recovery Team Structure

### 2.1 Roles and Responsibilities

| Role | Primary Responsibility | Contact Priority |
|------|----------------------|------------------|
| **Incident Commander** | Overall recovery coordination | 1st contact |
| **Technical Lead** | System restoration decisions | 1st contact |
| **Database Administrator** | Database recovery and validation | 2nd contact |
| **Network Administrator** | Network and infrastructure recovery | 2nd contact |
| **Application Developer** | Application deployment and testing | 3rd contact |
| **Security Officer** | Security validation and access control | 2nd contact |
| **Communications Lead** | Stakeholder communication | 1st contact |

### 2.2 Contact Information

**Emergency Contact List:** (Maintain in secure location)
- On-call rotation schedule
- Escalation matrix
- External vendor contacts (cloud provider, ISP, etc.)

---

## 3. Recovery Procedures by Scenario

### 3.1 Scenario 1: Database Failure

**Symptoms:**
- Database connection errors
- Data inconsistency
- Slow query performance
- Corruption detected

**Recovery Steps:**

1. **Immediate Actions (0-15 minutes)**
   ```bash
   # Stop application services to prevent further corruption
   systemctl stop backend-api
   systemctl stop frontend-server
   
   # Verify database status
   pg_isready -h localhost -p 5432
   psql -U postgres -c "SELECT pg_is_in_recovery();"
   ```

2. **Assessment (15-30 minutes)**
   - Check database logs: `/var/log/postgresql/postgresql-*.log`
   - Verify backup availability
   - Determine last known good state
   - Calculate data loss window

3. **Recovery Execution (30 minutes - 2 hours)**
   ```bash
   # Stop PostgreSQL service
   systemctl stop postgresql
   
   # Restore from latest backup
   cd /backup/postgresql
   LATEST_BACKUP=$(ls -t | head -1)
   
   # Restore base backup
   pg_basebackup -h backup-server -D /var/lib/postgresql/data -U replication -P
   
   # Apply WAL files for point-in-time recovery
   cp /backup/wal/*.wal /var/lib/postgresql/data/pg_wal/
   
   # Configure recovery
   cat > /var/lib/postgresql/data/recovery.conf << EOF
   restore_command = 'cp /backup/wal/%f %p'
   recovery_target_time = '$(date -u +"%Y-%m-%d %H:%M:%S")'
   EOF
   
   # Start PostgreSQL in recovery mode
   systemctl start postgresql
   ```

4. **Validation (2-3 hours)**
   ```sql
   -- Verify data integrity
   SELECT COUNT(*) FROM vessel_visit_notifications;
   SELECT MAX(created_at) FROM vessel_visit_notifications;
   
   -- Check for corruption
   SELECT * FROM pg_stat_database WHERE datname = 'port_logistics';
   
   -- Verify critical tables
   \dt+
   ```

5. **Service Restoration (3-4 hours)**
   ```bash
   # Restart application services
   systemctl start backend-api
   systemctl start frontend-server
   
   # Verify health endpoints
   curl http://localhost:5000/health
   curl http://localhost:3000/health
   ```

**Expected RTO:** 4 hours  
**Expected RPO:** 15 minutes

---

### 3.2 Scenario 2: Application Server Failure

**Symptoms:**
- HTTP 502/503 errors
- Server unreachable
- High CPU/memory usage
- Application crashes

**Recovery Steps:**

1. **Immediate Actions (0-5 minutes)**
   ```bash
   # Check server status
   systemctl status backend-api
   systemctl status frontend-server
   
   # Check resource usage
   top -bn1 | head -20
   df -h
   free -m
   ```

2. **Failover to Standby (5-15 minutes)**
   ```bash
   # Update load balancer to redirect traffic
   # (Assuming HAProxy or similar)
   
   # Disable failed server
   echo "disable server backend/server1" | socat stdio /var/run/haproxy.sock
   
   # Verify standby server is healthy
   curl http://standby-server:5000/health
   
   # Enable standby server
   echo "enable server backend/standby1" | socat stdio /var/run/haproxy.sock
   ```

3. **Primary Server Recovery (15 minutes - 2 hours)**
   ```bash
   # Pull latest code
   cd /opt/port-logistics
   git fetch origin
   git checkout main
   git pull
   
   # Restore configuration
   cp /backup/config/.env /opt/port-logistics/backend/.env
   
   # Rebuild application
   cd backend
   npm install
   npm run build
   
   # Restart services
   systemctl restart backend-api
   ```

4. **Validation and Switchback (2-3 hours)**
   ```bash
   # Run health checks
   npm run test:health
   
   # Gradual traffic migration
   # Redirect 10% traffic to recovered server
   # Monitor for 15 minutes
   # Increase to 50%, then 100%
   ```

**Expected RTO:** 3 hours  
**Expected RPO:** 0 minutes (no data loss)

---

### 3.3 Scenario 3: Complete Data Center Failure

**Symptoms:**
- All services unreachable
- Network connectivity lost
- Physical infrastructure damage

**Recovery Steps:**

1. **Disaster Declaration (0-30 minutes)**
   - Incident Commander declares disaster
   - Activate DR team
   - Notify stakeholders
   - Initiate communication plan

2. **Secondary Site Activation (30 minutes - 2 hours)**
   ```bash
   # Connect to secondary data center
   ssh dr-admin@secondary-datacenter.example.com
   
   # Verify backup data availability
   ls -lh /backup/latest/
   
   # Promote database replica to primary
   psql -U postgres -c "SELECT pg_promote();"
   
   # Update DNS records to point to secondary site
   # (Manual process or automated via DNS provider API)
   ```

3. **Service Deployment (2-4 hours)**
   ```bash
   # Deploy application stack
   cd /opt/deployment
   ./deploy-full-stack.sh --environment=production --site=secondary
   
   # Verify all services
   ./health-check-all.sh
   ```

4. **Data Synchronization (4-6 hours)**
   - Verify last successful backup timestamp
   - Calculate data loss window
   - Coordinate with operations team for manual data entry if needed

5. **Go-Live Decision (6-8 hours)**
   - Technical Lead validates all systems
   - Security Officer validates access controls
   - Incident Commander approves go-live
   - Communications Lead notifies users

**Expected RTO:** 8 hours  
**Expected RPO:** 15 minutes

---

### 3.4 Scenario 4: Authentication Service Failure

**Symptoms:**
- Users cannot login
- Token validation errors
- IAM provider unreachable

**Recovery Steps:**

1. **Immediate Actions (0-15 minutes)**
   ```bash
   # Check IAM service status
   curl https://iam-provider.example.com/health
   
   # Verify network connectivity
   ping iam-provider.example.com
   traceroute iam-provider.example.com
   ```

2. **Fallback Authentication (15-30 minutes)**
   ```bash
   # Enable local authentication mode
   cd /opt/port-logistics/backend
   
   # Update configuration
   export AUTH_MODE=local
   export ENABLE_CACHED_TOKENS=true
   
   # Restart authentication service
   systemctl restart auth-service
   ```

3. **Cached Credentials Extension (30-60 minutes)**
   ```javascript
   // Extend token validity temporarily
   // In auth configuration
   {
     "tokenCacheEnabled": true,
     "tokenCacheDuration": 3600, // 1 hour
     "allowOfflineAuth": true
   }
   ```

4. **Primary IAM Restoration (1-2 hours)**
   - Coordinate with IAM provider
   - Test authentication flow
   - Gradually switch back to primary IAM

**Expected RTO:** 1 hour  
**Expected RPO:** 0 minutes

---

## 4. Recovery Validation Checklist

### 4.1 Critical Services Validation

- [ ] Database accessible and responsive
- [ ] All critical tables present and consistent
- [ ] Backend API responding to health checks
- [ ] Frontend application loading correctly
- [ ] Authentication and authorization working
- [ ] Vessel Visit Notification submission functional
- [ ] Dock assignment algorithm operational
- [ ] Cargo manifest management accessible

### 4.2 Data Integrity Validation

```sql
-- Run these queries to validate data integrity

-- Check record counts match expected values
SELECT 'vessels' as table_name, COUNT(*) as count FROM vessels
UNION ALL
SELECT 'docks', COUNT(*) FROM docks
UNION ALL
SELECT 'vessel_visit_notifications', COUNT(*) FROM vessel_visit_notifications
UNION ALL
SELECT 'cargo_manifests', COUNT(*) FROM cargo_manifests;

-- Verify latest transactions
SELECT MAX(created_at) as latest_transaction, 
       COUNT(*) as recent_count
FROM vessel_visit_notifications
WHERE created_at > NOW() - INTERVAL '1 hour';

-- Check for orphaned records
SELECT COUNT(*) as orphaned_manifests
FROM cargo_manifests cm
LEFT JOIN vessel_visit_notifications vvn ON cm.vvn_id = vvn.id
WHERE vvn.id IS NULL;
```

### 4.3 Performance Validation

```bash
# API response time test
for i in {1..10}; do
  curl -w "@curl-format.txt" -o /dev/null -s http://localhost:5000/api/vessels
done

# Database query performance
psql -U postgres -c "EXPLAIN ANALYZE SELECT * FROM vessel_visit_notifications WHERE status = 'pending';"

# Concurrent user simulation
ab -n 1000 -c 50 http://localhost:5000/api/health
```

### 4.4 Security Validation

- [ ] SSL certificates valid
- [ ] Firewall rules applied
- [ ] Access logs enabled
- [ ] Audit logging functional
- [ ] User permissions correct
- [ ] API keys rotated if compromised

---

## 5. Post-Recovery Actions

### 5.1 Immediate (0-24 hours)

1. **Monitoring Enhancement**
   - Increase monitoring frequency
   - Set up additional alerts
   - Assign dedicated observer

2. **Stakeholder Communication**
   - Send recovery completion notice
   - Provide incident summary
   - Schedule post-mortem meeting

3. **Documentation**
   - Record actual recovery time
   - Document deviations from plan
   - Note lessons learned

### 5.2 Short-term (1-7 days)

1. **Root Cause Analysis**
   - Investigate failure cause
   - Identify contributing factors
   - Develop prevention measures

2. **Plan Updates**
   - Update recovery procedures based on experience
   - Revise time estimates
   - Improve automation

3. **Backup Verification**
   - Verify all backups are current
   - Test backup restoration
   - Update backup schedules if needed

### 5.3 Long-term (1-4 weeks)

1. **Process Improvements**
   - Implement preventive measures
   - Enhance monitoring and alerting
   - Conduct training sessions

2. **Infrastructure Hardening**
   - Address identified weaknesses
   - Improve redundancy
   - Update disaster recovery plan

---

## 6. Communication Templates

### 6.1 Initial Incident Notification

**Subject:** [URGENT] System Incident - Port Logistics System

**Body:**
```
An incident has been detected affecting the Port Logistics Management System.

Incident ID: [AUTO-GENERATED]
Severity: [Critical/High/Medium]
Affected Services: [List services]
Estimated Impact: [Description]
Current Status: [Investigation/Recovery in progress]

Recovery team has been activated. Updates will be provided every 30 minutes.

Next update: [Time]

For urgent inquiries, contact: [Emergency contact]
```

### 6.2 Recovery Progress Update

**Subject:** [UPDATE] System Recovery Progress - Port Logistics System

**Body:**
```
Recovery Progress Update - [Timestamp]

Current Status: [Percentage complete]
Services Restored: [List]
Services Still Offline: [List]
Estimated Full Recovery: [Time]

Recent Actions:
- [Action 1]
- [Action 2]

Next Steps:
- [Step 1]
- [Step 2]

Next update: [Time]
```

### 6.3 Recovery Completion Notice

**Subject:** [RESOLVED] System Recovery Complete - Port Logistics System

**Body:**
```
The Port Logistics Management System has been fully restored.

Incident ID: [ID]
Recovery Completed: [Timestamp]
Total Downtime: [Duration]
Services Restored: All critical services operational

Recovery Metrics:
- RTO Target: 4 hours | Actual: [Actual time]
- RPO Target: 15 minutes | Actual: [Actual data loss]

All systems have been validated and are operating normally.

A detailed post-incident report will be provided within 48 hours.

Thank you for your patience.
```

---

## 7. Recovery Scripts

### 7.1 Quick Recovery Script

```bash
#!/bin/bash
# quick-recovery.sh - Automated recovery for common scenarios

set -e

echo "=== Port Logistics DR - Quick Recovery ==="
echo "Starting recovery at $(date)"

# Function to check service health
check_health() {
    local service=$1
    local url=$2
    echo "Checking $service..."
    if curl -f -s "$url" > /dev/null; then
        echo "✓ $service is healthy"
        return 0
    else
        echo "✗ $service is down"
        return 1
    fi
}

# Stop all services
echo "Stopping services..."
systemctl stop backend-api frontend-server

# Restore database from latest backup
echo "Restoring database..."
./restore-database.sh --latest

# Restart services
echo "Starting services..."
systemctl start postgresql
sleep 5
systemctl start backend-api
sleep 5
systemctl start frontend-server

# Health checks
echo "Running health checks..."
check_health "Database" "http://localhost:5432"
check_health "Backend API" "http://localhost:5000/health"
check_health "Frontend" "http://localhost:3000/health"

echo "=== Recovery completed at $(date) ==="
```

### 7.2 Database Restore Script

```bash
#!/bin/bash
# restore-database.sh - Database restoration script

BACKUP_DIR="/backup/postgresql"
RESTORE_POINT="${1:-latest}"

echo "=== Database Restoration ==="

# Find backup
if [ "$RESTORE_POINT" = "latest" ]; then
    BACKUP_FILE=$(ls -t $BACKUP_DIR/*.sql.gz | head -1)
else
    BACKUP_FILE="$BACKUP_DIR/$RESTORE_POINT"
fi

echo "Restoring from: $BACKUP_FILE"

# Stop database
systemctl stop postgresql

# Clear data directory
rm -rf /var/lib/postgresql/data/*

# Restore
gunzip -c "$BACKUP_FILE" | psql -U postgres

# Start database
systemctl start postgresql

echo "Database restoration complete"
```

---

## 8. Testing and Maintenance

### 8.1 Monthly Recovery Drill

- Test one recovery scenario
- Measure actual RTO/RPO
- Update procedures based on results
- Train team members

### 8.2 Quarterly Full DR Test

- Simulate complete data center failure
- Execute full recovery to secondary site
- Validate all services and data
- Document lessons learned

### 8.3 Annual Plan Review

- Review and update all procedures
- Update contact information
- Validate backup strategies
- Assess new risks and scenarios

---

## 9. Appendices

### Appendix A: Recovery Time Log Template

| Timestamp | Action | Duration | Status | Notes |
|-----------|--------|----------|--------|-------|
| | | | | |

### Appendix B: Backup Inventory

| Component | Location | Last Backup | Size | Retention |
|-----------|----------|-------------|------|-----------|
| Database | /backup/postgresql | | | 30 days |
| Application | Git repository | | | Indefinite |
| Configuration | /backup/config | | | 30 days |

### Appendix C: External Dependencies

| Service | Provider | Contact | SLA | Backup Plan |
|---------|----------|---------|-----|-------------|
| IAM | [Provider] | [Contact] | 99.9% | Local auth |
| Cloud Storage | [Provider] | [Contact] | 99.99% | Local cache |
| DNS | [Provider] | [Contact] | 100% | Secondary DNS |

---

**Document Status:** DRAFT - Ready for Testing

**Next Review Date:** After first DR drill

**Approval Required:** Technical Lead, Incident Commander, Port Authority
