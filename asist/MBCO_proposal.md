# Minimum Business Continuity Objective (MBCO) Proposal
## Port Logistics Management System

**Document Version:** 1.0  
**Date:** November 23, 2025  
**Status:** Pending Stakeholder Approval  
**Prepared by:** Development Team 3DH-04

---

## 1. Executive Summary

This document defines the Minimum Business Continuity Objective (MBCO) for the Port Logistics Management System. The MBCO establishes measurable thresholds for acceptable downtime and service degradation to ensure critical port operations can continue during system disruptions while maintaining safety and operational integrity.

---

## 2. MBCO Definition

### 2.1 Maximum Acceptable Downtime

| Service Component | Maximum Downtime | Recovery Priority |
|-------------------|------------------|-------------------|
| **Vessel Visit Notification (VVN) Submission** | 4 hours | Critical (P1) |
| **VVN Approval/Rejection System** | 2 hours | Critical (P1) |
| **Dock Assignment Algorithm** | 4 hours | Critical (P1) |
| **Cargo Manifest Management** | 6 hours | High (P2) |
| **Resource Scheduling System** | 8 hours | High (P2) |
| **3D Visualization Interface** | 24 hours | Medium (P3) |
| **Reporting & Analytics** | 48 hours | Low (P4) |
| **User Authentication (IAM)** | 1 hour | Critical (P1) |

**Overall System Availability Target:** 99.5% (approximately 43.8 hours downtime per year)

### 2.2 Minimum Service Capacity During Degradation

| Degradation Scenario | Minimum Acceptable Capacity | Operational Impact |
|---------------------|----------------------------|-------------------|
| **Peak Load Handling** | 70% of normal throughput | Delayed processing acceptable |
| **Concurrent User Sessions** | 60% of maximum users | Queue-based access control |
| **API Response Time** | ≤ 5 seconds (vs. normal ≤ 2s) | Acceptable for critical operations |
| **Database Query Performance** | 50% of normal speed | Read-only mode if necessary |
| **Container Position Updates** | Real-time → 15-minute batch | Manual verification required |

### 2.3 Critical Business Functions

The following functions MUST remain operational or be recoverable within MBCO thresholds:

1. **Vessel Visit Management** (RTO: 2 hours, RPO: 15 minutes)
   - Accept new VVN submissions
   - Process approval/rejection decisions
   - Maintain audit logs

2. **Dock & Berth Management** (RTO: 4 hours, RPO: 30 minutes)
   - View current dock assignments
   - Execute dock assignment algorithm
   - Access berth position data

3. **Safety-Critical Data** (RTO: 1 hour, RPO: 5 minutes)
   - Crew information
   - Cargo manifest (hazardous materials)
   - Emergency contact information

4. **Authentication & Authorization** (RTO: 1 hour, RPO: 0 minutes)
   - User login (OIDC/OAuth2)
   - Role-based access control (RBAC)
   - Session management

---

## 3. Measurable Metrics

### 3.1 Recovery Time Objective (RTO)
- **Critical Services (P1):** ≤ 4 hours
- **High Priority Services (P2):** ≤ 8 hours
- **Medium Priority Services (P3):** ≤ 24 hours
- **Low Priority Services (P4):** ≤ 48 hours

### 3.2 Recovery Point Objective (RPO)
- **Transactional Data (VVN, Manifests):** ≤ 15 minutes
- **Master Data (Vessels, Docks, Organizations):** ≤ 1 hour
- **Configuration & User Preferences:** ≤ 24 hours
- **Logs & Analytics:** ≤ 7 days

### 3.3 Service Level Indicators (SLIs)

| Metric | Normal Operation | Degraded Mode | Unacceptable |
|--------|-----------------|---------------|--------------|
| **System Uptime** | ≥ 99.5% | 95-99.5% | < 95% |
| **API Success Rate** | ≥ 99.9% | 95-99.9% | < 95% |
| **Page Load Time** | ≤ 2 seconds | 2-5 seconds | > 5 seconds |
| **Data Synchronization Lag** | Real-time | ≤ 15 minutes | > 15 minutes |
| **Concurrent Users Supported** | 500+ | 300-500 | < 300 |

---

## 4. Alignment with Identified Risks

### 4.1 Risk Assessment Summary

| Risk Category | Identified Risk | MBCO Mitigation |
|--------------|----------------|-----------------|
| **Infrastructure** | Server hardware failure | RTO ≤ 4 hours with backup servers |
| **Network** | Internet connectivity loss | Offline mode for critical data entry |
| **Database** | Data corruption or loss | RPO ≤ 15 minutes via continuous backup |
| **Security** | Authentication service outage | Cached credentials valid for 1 hour |
| **Integration** | External IAM provider failure | Fallback to local authentication |
| **Human Error** | Accidental data deletion | Point-in-time recovery within 24 hours |
| **Natural Disaster** | Data center unavailability | Geographic redundancy with 4-hour failover |

### 4.2 Business Impact Analysis

| Downtime Duration | Business Impact | Financial Impact (Estimated) |
|------------------|----------------|------------------------------|
| **0-2 hours** | Minimal - Operations continue with manual workarounds | < €5,000 |
| **2-8 hours** | Moderate - Delayed vessel processing, queue buildup | €5,000 - €25,000 |
| **8-24 hours** | Significant - Port capacity reduced, customer complaints | €25,000 - €100,000 |
| **> 24 hours** | Severe - Port operations severely impacted, regulatory issues | > €100,000 |

---

## 5. Backup and Recovery Capabilities

### 5.1 Current Backup Strategy

| Component | Backup Frequency | Retention Period | Storage Location |
|-----------|-----------------|------------------|------------------|
| **Database (PostgreSQL)** | Every 15 minutes (incremental) | 30 days | Primary + Cloud |
| **Database (Full)** | Daily at 02:00 UTC | 90 days | Primary + Cloud |
| **Application Code** | On commit (Git) | Indefinite | GitHub + Mirror |
| **Configuration Files** | Daily | 30 days | Version control |
| **User-Uploaded Documents** | Real-time replication | 90 days | Object storage |
| **System Logs** | Hourly | 365 days | Log aggregation service |

### 5.2 Recovery Procedures

1. **Automated Recovery** (0-15 minutes)
   - Health checks trigger automatic failover
   - Load balancer redirects to healthy instances
   - Database replica promotion

2. **Manual Recovery** (15 minutes - 4 hours)
   - Restore from latest backup
   - Verify data integrity
   - Gradual service restoration by priority

3. **Disaster Recovery** (4-24 hours)
   - Activate secondary data center
   - Full system rebuild from backups
   - Comprehensive testing before production

### 5.3 Infrastructure Requirements

- **Primary Environment:** Production servers with load balancing
- **Secondary Environment:** Hot standby with real-time replication
- **Backup Environment:** Cold standby for disaster recovery
- **Monitoring:** 24/7 automated monitoring with alerting
- **Support:** On-call team with 30-minute response time

---

## 6. Degraded Operation Modes

### 6.1 Level 1 - Minor Degradation (95-99.5% capacity)
- **Trigger:** Single service component failure
- **Actions:** 
  - Automatic failover to redundant systems
  - Performance monitoring increased
  - Non-critical features may be disabled
- **User Impact:** Minimal, slight performance reduction

### 6.2 Level 2 - Moderate Degradation (70-95% capacity)
- **Trigger:** Multiple component failures or high load
- **Actions:**
  - Read-only mode for non-critical operations
  - Queue-based request processing
  - 3D visualization disabled
  - Reporting delayed
- **User Impact:** Noticeable delays, some features unavailable

### 6.3 Level 3 - Severe Degradation (< 70% capacity)
- **Trigger:** Major system failure or disaster
- **Actions:**
  - Critical functions only (VVN, Dock Assignment, Safety Data)
  - Manual workarounds activated
  - Emergency communication protocols
  - Disaster recovery initiated
- **User Impact:** Significant, manual processes required

---

## 7. Testing and Validation

### 7.1 Business Continuity Testing Schedule

| Test Type | Frequency | Scope | Success Criteria |
|-----------|-----------|-------|------------------|
| **Backup Verification** | Weekly | Random sample restore | 100% data integrity |
| **Failover Test** | Monthly | Automated failover | RTO ≤ 15 minutes |
| **Disaster Recovery Drill** | Quarterly | Full system recovery | RTO ≤ 4 hours |
| **Load Testing** | Before each release | Performance under stress | Meets SLI thresholds |
| **Security Incident Response** | Bi-annually | Simulated breach | Containment ≤ 1 hour |

### 7.2 Validation Metrics

- **Backup Success Rate:** ≥ 99.9%
- **Recovery Test Success Rate:** ≥ 95%
- **Mean Time to Detect (MTTD):** ≤ 5 minutes
- **Mean Time to Respond (MTTR):** ≤ 30 minutes
- **Mean Time to Recover (MTTR):** ≤ 4 hours (critical services)

---

## 8. Stakeholder Responsibilities

### 8.1 Development Team
- Implement redundancy and failover mechanisms
- Maintain backup and recovery procedures
- Conduct regular testing and drills
- Document recovery procedures

### 8.2 Port Authority
- Define acceptable business impact thresholds
- Approve MBCO parameters
- Participate in disaster recovery drills
- Maintain manual backup procedures

### 8.3 System Administrator
- Monitor system health 24/7
- Execute recovery procedures
- Maintain backup infrastructure
- Report incidents and recovery metrics

### 8.4 Logistics Operators
- Follow degraded operation procedures
- Report system issues promptly
- Maintain manual operation capability
- Validate data after recovery

---

## 9. Review and Approval Process

### 9.1 Review Criteria

This MBCO proposal must be reviewed against:
- Measurable terms defined (RTO, RPO, SLIs)
- Alignment with identified risks
- Backup and recovery capabilities documented
- Financial impact assessment included
- Testing and validation procedures established

### 9.2 Stakeholder Approval

| Stakeholder Role | Name | Approval Status | Date | Signature |
|-----------------|------|----------------|------|-----------|
| **Project Manager** | _______________ | [ ] Approved [ ] Rejected | __________ | ___________ |
| **Port Authority Representative** | _______________ | [ ] Approved [ ] Rejected | __________ | ___________ |
| **Technical Lead** | _______________ | [ ] Approved [ ] Rejected | __________ | ___________ |
| **Operations Manager** | _______________ | [ ] Approved [ ] Rejected | __________ | ___________ |
| **Security Officer** | _______________ | [ ] Approved [ ] Rejected | __________ | ___________ |

### 9.3 Approval Comments

_Space for stakeholder feedback and conditions:_

---

---

## 10. Implementation Roadmap

### Phase 1 - Immediate (Sprint B/C)
- Implement automated backup verification
- Configure health checks and monitoring
- Document recovery procedures
- Establish on-call rotation

### Phase 2 - Short-term (Next 3 months)
- Deploy hot standby environment
- Implement automated failover
- Conduct first disaster recovery drill
- Train staff on degraded operation modes

### Phase 3 - Long-term (6-12 months)
- Establish geographic redundancy
- Implement advanced monitoring and alerting
- Optimize RTO/RPO based on real-world data
- Annual MBCO review and update

---

## 11. Revision History

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2025-11-23 | Development Team 3DH-04 | Initial MBCO proposal |

---

## 12. References

- [Project Glossary](glossary.md)
- [Definition of Done and Definition of Ready](definition_of_DoR_and_DoD.md)
- ISO 22301:2019 - Security and resilience — Business continuity management systems
- NIST SP 800-34 Rev. 1 - Contingency Planning Guide for Federal Information Systems

---

**Document Status:** DRAFT - Pending Stakeholder Review and Approval
