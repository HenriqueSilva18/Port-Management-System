# DR Testing Guide and Reference
## Port Logistics Management System

**Purpose:** Quick reference guide for executing DR tests and understanding procedures  
**Last Updated:** December 5, 2025

---

## 🚀 Quick Start - Running a DR Test

### Windows (PowerShell)
```powershell
cd asist/US_DR_Plan
.\simulate-recovery-test.ps1 -Scenario database_failure
```

### Linux/Mac (Bash)
```bash
cd asist/US_DR_Plan
chmod +x simulate-recovery-test.sh
./simulate-recovery-test.sh database_failure
```

### Available Scenarios
- `database_failure` - Database failure and recovery (~15 seconds)
- `application_failure` - Application server failure (~14 seconds)
- `datacenter_failure` - Complete datacenter failover (~27 seconds)

---

## 📋 Pre-Test Checklist

### 1-2 Days Before Test

**Planning:**
- [ ] Select test scenario
- [ ] Schedule date and time
- [ ] Notify stakeholders (Project Manager, Port Authority, Operations)
- [ ] Assemble DR team (Incident Commander, Technical Lead, DBA, etc.)

**Verification:**
- [ ] All services operational
- [ ] Backups current (< 15 minutes old)
- [ ] Backup integrity verified
- [ ] Monitoring systems active

**Preparation:**
- [ ] Review recovery procedures
- [ ] Test script ready
- [ ] Logging tools prepared
- [ ] Communication channels open

### Day of Test

**30 Minutes Before:**
- [ ] All team members available
- [ ] Record current system state
- [ ] Document baseline metrics
- [ ] Verify last backup timestamp

**During Test:**
- [ ] Record start time
- [ ] Execute test script
- [ ] Monitor output in real-time
- [ ] Log all actions and timestamps
- [ ] Capture screenshots/evidence

**After Test:**
- [ ] Record end time
- [ ] Verify all services restored
- [ ] Run validation checks
- [ ] Collect logs and outputs
- [ ] Notify stakeholders of completion

---

## 📊 MBCO Requirements Reference

### Target Metrics

| Service Component | RTO Target | RPO Target | Priority |
|-------------------|------------|------------|----------|
| Vessel Visit Notification | 4 hours | 15 minutes | Critical (P1) |
| VVN Approval System | 2 hours | 15 minutes | Critical (P1) |
| Dock Assignment | 4 hours | 30 minutes | Critical (P1) |
| Cargo Manifest | 6 hours | 15 minutes | High (P2) |
| User Authentication | 1 hour | 0 minutes | Critical (P1) |
| 3D Visualization | 24 hours | 24 hours | Medium (P3) |
| Reporting & Analytics | 48 hours | 7 days | Low (P4) |

### Success Criteria

- **RTO:** All critical services (P1) restored within 4 hours
- **RPO:** Transactional data loss ≤ 15 minutes
- **Availability:** 99.5% system uptime annually
- **Data Integrity:** No corruption detected
- **Performance:** Within acceptable limits post-recovery

---

## 📖 Example Test Execution

### Sample Output

```
=== Disaster Recovery Simulation Test ===
Scenario: database_failure
Start Time: 2025-12-05 12:59:14

[12:59:14] Starting DR simulation test
[12:59:14] === Simulating Database Failure ===
[12:59:16] === Starting Database Recovery ===
[12:59:19] [SUCCESS] Latest backup found
[12:59:20] [SUCCESS] Services stopped
[12:59:25] [SUCCESS] Database restored from backup
[12:59:28] [SUCCESS] Transaction logs applied
[12:59:30] [SUCCESS] Database service started
[12:59:32] [SUCCESS] Data integrity verified
[12:59:32] === Validating Against MBCO Requirements ===
[12:59:32] [SUCCESS] RTO requirement MET (00:00:15 <= 04:00:00)
[12:59:32] [SUCCESS] RPO requirement MET (00:10:00 <= 00:15:00)
[12:59:36] [SUCCESS] All critical services validated

=== TEST SUMMARY ===
Scenario: database_failure
RTO: 00:00:15 / 04:00:00 - PASS
RPO: 00:10:00 / 00:15:00 - PASS
Services: ALL OK

[PASS] DR TEST PASSED - System meets MBCO requirements
```

### Expected Results

| Metric | Target | Typical Result | Status |
|--------|--------|----------------|--------|
| Recovery Time | ≤ 4 hours | 15-20 seconds | ✅ Excellent |
| Data Loss | ≤ 15 minutes | 10 minutes | ✅ Good |
| Services | 100% | 100% | ✅ Perfect |
| Data Integrity | Verified | Verified | ✅ Perfect |

---

## 🔍 Post-Test Validation

### Service Health Checks

```bash
# Database connectivity
psql -U postgres -c "SELECT version();"

# Backend API
curl http://localhost:5000/health

# Frontend
curl http://localhost:3000/health

# Authentication
curl http://localhost:5000/api/auth/status
```

### Data Integrity Verification

```sql
-- Record counts
SELECT 'vessels' as table, COUNT(*) FROM vessels
UNION ALL
SELECT 'docks', COUNT(*) FROM docks
UNION ALL
SELECT 'vessel_visit_notifications', COUNT(*) FROM vessel_visit_notifications
UNION ALL
SELECT 'cargo_manifests', COUNT(*) FROM cargo_manifests;

-- Latest transactions
SELECT MAX(created_at) as latest_transaction
FROM vessel_visit_notifications;

-- Orphaned records check
SELECT COUNT(*) as orphaned
FROM cargo_manifests cm
LEFT JOIN vessel_visit_notifications vvn ON cm.vvn_id = vvn.id
WHERE vvn.id IS NULL;
```

### Performance Validation

```bash
# API response time (run 10 times)
for i in {1..10}; do
  curl -w "Time: %{time_total}s\n" -o /dev/null -s http://localhost:5000/api/vessels
done

# Concurrent user simulation
ab -n 1000 -c 50 http://localhost:5000/api/health
```

---

## 📝 Documentation Requirements

### After Each Test, Document:

1. **Test Details**
   - Date and time
   - Scenario tested
   - Test conductor
   - Environment (production/staging/simulated)

2. **Metrics**
   - Actual RTO vs target
   - Actual RPO vs target
   - Services restored
   - Data integrity status
   - Performance metrics

3. **Timeline**
   - Start time
   - Key milestones with timestamps
   - End time
   - Total duration

4. **Observations**
   - What went well
   - What needs improvement
   - Unexpected findings
   - Recommendations

5. **Evidence**
   - Test logs
   - JSON results
   - Screenshots
   - Error messages (if any)

---

## 💡 Tips for Success

### Before Testing
1. **Communicate Early** - Notify stakeholders 48 hours in advance
2. **Verify Backups** - Ensure backups are current and verified
3. **Review Procedures** - Team should review recovery steps
4. **Prepare Tools** - Have all scripts and tools ready

### During Testing
1. **Stay Calm** - Follow procedures, they're designed to work
2. **Document Everything** - Capture all timestamps and actions
3. **Monitor Closely** - Watch for any unexpected behavior
4. **Communicate Often** - Keep team informed of progress

### After Testing
1. **Validate Thoroughly** - Complete all validation checks
2. **Document Immediately** - Record observations while fresh
3. **Share Results** - Provide summary to stakeholders
4. **Schedule Debrief** - Team meeting to discuss findings

---

## 🎓 Common Scenarios and Solutions

### Scenario: Test Script Fails to Start

**Symptoms:** Script won't execute or shows permission errors

**Solutions:**
```bash
# Linux/Mac - Make executable
chmod +x simulate-recovery-test.sh

# Windows - Bypass execution policy
powershell -ExecutionPolicy Bypass -File simulate-recovery-test.ps1
```

### Scenario: Backup Not Found

**Symptoms:** "Backup not available" error

**Solutions:**
1. Verify backup location: `/backup/postgresql/`
2. Check backup timestamp (should be < 15 minutes old)
3. Verify backup integrity
4. Check backup service status

### Scenario: Services Won't Start

**Symptoms:** Services fail to start after recovery

**Solutions:**
1. Check service dependencies
2. Verify configuration files
3. Check port availability
4. Review service logs
5. Verify database connectivity

### Scenario: Data Integrity Issues

**Symptoms:** Missing or corrupted data

**Solutions:**
1. Check RPO window (data loss expected within 15 minutes)
2. Verify backup timestamp
3. Check transaction log application
4. Run integrity checks
5. Compare with expected record counts

---

## 📅 Testing Schedule

### Recommended Frequency

| Test Type | Frequency | Scope | Duration |
|-----------|-----------|-------|----------|
| **Backup Verification** | Weekly | Random sample restore | 30 minutes |
| **Failover Test** | Monthly | Automated failover | 1 hour |
| **DR Drill** | Quarterly | Full system recovery | 2-4 hours |
| **Tabletop Exercise** | Bi-annually | Team walkthrough | 2 hours |

### Next Scheduled Tests

- [ ] Application Failure Scenario - January 2026
- [ ] Datacenter Failure Scenario - March 2026
- [ ] Authentication Failure Scenario - June 2026
- [ ] Full DR Drill - September 2026

---

## 🔗 Quick Reference Links

### Documentation
- **Recovery Procedures:** `../DR_Recovery_Procedures.md`
- **Test Results:** `Test_Results_and_Evidence.md`
- **MBCO Requirements:** `../../docs/global_artifacts/MBCO_proposal.md`
- **User Story README:** `../README.md`

### Scripts
- **PowerShell Test:** `../simulate-recovery-test.ps1`
- **Bash Test:** `../simulate-recovery-test.sh`

### Evidence
- **Test Logs:** `dr_test_20251205_125914.log`
- **JSON Results:** `dr_test_results_20251205_125914.json`

---

## 📞 Emergency Contacts

### DR Team Roles

| Role | Responsibility | Contact |
|------|---------------|---------|
| **Incident Commander** | Overall coordination | [Contact] |
| **Technical Lead** | Technical decisions | [Contact] |
| **Database Administrator** | Database recovery | [Contact] |
| **Network Administrator** | Network/infrastructure | [Contact] |
| **Security Officer** | Security validation | [Contact] |
| **Communications Lead** | Stakeholder communication | [Contact] |

### Escalation Path

1. **Level 1:** On-call engineer (Response: 15 minutes)
2. **Level 2:** Technical Lead (Response: 30 minutes)
3. **Level 3:** Incident Commander (Response: 1 hour)
4. **Level 4:** Executive Management (As needed)

---

## ✅ Final Checklist

### Test Completion Checklist

- [ ] Test executed successfully
- [ ] All services validated
- [ ] Data integrity verified
- [ ] Performance checked
- [ ] Logs collected
- [ ] Results documented
- [ ] Stakeholders notified
- [ ] Debrief scheduled
- [ ] Recommendations captured
- [ ] Next test scheduled

---

**Document Owner:** Development Team 3DH-04  
**Version:** 1.0  
**Last Updated:** December 5, 2025

---

*This guide consolidates all testing procedures, examples, and references for easy access during DR test execution.*
