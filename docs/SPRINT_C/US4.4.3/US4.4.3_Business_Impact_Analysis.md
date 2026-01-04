# US 4.4.3 - Business Impact Analysis (BIA)

## Document Information
- **User Story**: 4.4.3
- **Date**: January 2026
- **Version**: 1.0
- **Author**: Project Management Team
- **Related**: US 3.5.6 (Sprint B Risk Assessment)

---

## Executive Summary

This Business Impact Analysis (BIA) updates and adapts the risks identified in Sprint B (US 3.5.6) for the final Piraeus Port Management System solution. The document identifies potential business impacts for each critical system component, reclassifies previously identified risks, and ensures the continuity strategy remains relevant and evidence-based.

---

## Critical System Components

| Component | Technology Stack | Criticality | RTO | RPO |
|-----------|-----------------|-------------|-----|-----|
| **Backend API** | ASP.NET Core 8.0, EF Core 8.0, MySQL | Critical | 2h | 15min |
| **OEM Backend** | Node.js/TypeScript, MongoDB | High | 4h | 30min |
| **Frontend SPA** | Angular 20, Three.js | Medium | 6h | N/A |
| **IARTI Scheduler** | SWI-Prolog | High | 4h | N/A |
| **Authentication** | Keycloak OAuth2/OIDC | Critical | 1h | 15min |
| **Database (MySQL)** | MySQL 8.0 | Critical | 2h | 15min |
| **Database (MongoDB)** | MongoDB 6.0 | High | 4h | 30min |

> **RTO** = Recovery Time Objective | **RPO** = Recovery Point Objective

---

## Business Impact Matrix per Component

> [!NOTE]
> **Financial estimates** below are hypothetical projections representing the potential business losses a real-world port would experience during system outages. These figures demonstrate proper BIA methodology and are based on industry standards for port operations (delayed cargo handling, idle labor, missed schedules, etc.).

### 1. Backend API (ASP.NET Core)

| Impact Area | 1 Hour Outage | 4 Hour Outage | 24+ Hour Outage |
|-------------|---------------|---------------|-----------------|
| Vessel Scheduling | Minor delays | Significant delays | Port operations halt |
| Dock Management | Limited impact | Berth assignments delayed | Revenue loss |
| Documentation | Users wait | Backlog created | Critical |
| Financial | €500-1,000 | €2,000-5,000 | €10,000+ |

### 2. OEM Backend (Node.js/TypeScript)

| Impact Area | 1 Hour Outage | 4 Hour Outage | 24+ Hour Outage |
|-------------|---------------|---------------|-----------------|
| Execution Tracking | Delayed updates | Historical gaps | Data integrity issues |
| Incident Management | Minor delay | Response impacted | Safety concerns |
| Complementary Tasks | Tasks unlogged | Audit trail gaps | Compliance issues |
| Financial | €200-500 | €1,000-2,000 | €5,000+ |

### 3. IARTI Scheduler (Prolog)

| Impact Area | 1 Hour Outage | 4 Hour Outage | 24+ Hour Outage |
|-------------|---------------|---------------|-----------------|
| Daily Schedule Generation | Fall back to manual | Manual scheduling required | Significant delays |
| Optimization | Suboptimal plans | Efficiency loss | Revenue impact |
| Multi-Dock Operations | Delays | Reduced throughput | Major bottleneck |
| Financial | €500-1,000 | €3,000-6,000 | €15,000+ |

### 4. Authentication (Keycloak)

| Impact Area | 1 Hour Outage | 4 Hour Outage | 24+ Hour Outage |
|-------------|---------------|---------------|-----------------|
| User Access | All users locked out | Operations paralyzed | Emergency procedures |
| API Security | APIs inaccessible | Complete halt | Critical business impact |
| Audit Logging | Auth events missed | Compliance gaps | Regulatory issues |
| Financial | €1,000-2,000 | €5,000-10,000 | €25,000+ |

### 5. Database Systems

| Impact Area | MySQL Outage (1h/4h/24h) | MongoDB Outage (1h/4h/24h) |
|-------------|--------------------------|---------------------------|
| Data Loss | 15min max / 30min / 1-4h | 30min max / 1h / 4-8h |
| Recovery Effort | Low / Medium / High | Medium / Medium / High |
| Business Impact | €1,000 / €4,000 / €20,000+ | €500 / €2,000 / €8,000+ |

---

## Risk Reclassification Matrix

### Legend
- **Mitigated**: Risk reduced to acceptable level through implemented controls
- **Residual**: Risk remains but at acceptable level with ongoing monitoring
- **New**: Risk identified in Sprint C

| ID | Risk Description | Sprint B Status | Sprint C Status | Justification |
|----|-----------------|-----------------|-----------------|---------------|
| R01 | Unauthorized SSH/VPN Access | High (15) | **Mitigated → Low (6)** | VPN + fail2ban + time restrictions implemented |
| R02 | Automated Deployment Failure | Medium (8) | **Mitigated → Low (2)** | CI/CD with auto-rollback operational |
| R03 | Data Loss from Disk Failure | High (10) | **Mitigated → Low (2)** | Backup strategy (US 3.5.8) implemented |
| R04 | Data Access Outside DEI Network | High (12) | **Mitigated → Low (4)** | IP whitelist + subnet verification active |
| R05 | Keycloak Service Failure | High (15) | **Residual → Medium (6)** | HA not fully deployed; monitoring active |
| R06 | JWT Token Compromise | High (10) | **Mitigated → Low (4)** | HTTPS enforced, short token lifetime |
| R07 | Data Quality Issues | High (16) | **Residual → Medium (9)** | Validation improved; ongoing monitoring needed |
| R08 | MySQL Database Corruption | High (10) | **Mitigated → Low (2)** | Replication + automated backups active |
| R09 | API Security Vulnerabilities | High (12) | **Mitigated → Low (6)** | Rate limiting, CORS, security headers added |
| R10 | GDPR Non-Compliance | High (10) | **Mitigated → Low (4)** | Privacy policy + audit logs implemented |
| **R11** | **MongoDB Unavailability** | N/A | **New → Medium (8)** | OEM Backend MongoDB connectivity issues |
| **R12** | **IARTI Scheduler Timeout** | N/A | **New → Medium (9)** | Large vessel sets cause scheduling delays |
| **R13** | **3D Visualization Performance** | N/A | **New → Low (4)** | Three.js rendering on low-end devices |

---

## New Risks Identified (Sprint C)

### R11: MongoDB Unavailability

| Attribute | Value |
|-----------|-------|
| **Category** | Technical - Infrastructure |
| **Description** | OEM Backend MongoDB connection failures preventing execution tracking |
| **Likelihood** | Medium (3) |
| **Impact** | High (4) |
| **Risk Score** | 12 → **Mitigated to 8 (Medium)** |
| **Mitigation** | Connection retry logic, fallback to local storage, health checks |

### R12: IARTI Scheduler Timeout

| Attribute | Value |
|-----------|-------|
| **Category** | Operational - Performance |
| **Description** | Optimal scheduling algorithm times out with large vessel sets (>10 vessels) |
| **Likelihood** | Medium (3) |
| **Impact** | High (3) |
| **Risk Score** | 9 (Medium) |
| **Mitigation** | Automatic algorithm selection (optimal/heuristic/genetic based on size) |

### R13: 3D Visualization Performance

| Attribute | Value |
|-----------|-------|
| **Category** | Technical - Performance |
| **Description** | Three.js 3D port visualization slow on older devices |
| **Likelihood** | Low (2) |
| **Impact** | Low (2) |
| **Risk Score** | 4 (Low) |
| **Mitigation** | LOD (Level of Detail), performance mode toggle, optional 2D fallback |

---

## Continuity Strategy Summary

### Current Controls in Place

| Control | Status | Coverage |
|---------|--------|----------|
| VPN Access Restriction | ✅ Active | R01, R04 |
| IP Whitelist (DEI Network) | ✅ Active | R04 |
| Time-Based Access (08:00-22:00) | ✅ Active | R01 |
| Fail2ban | ✅ Active | R01 |
| CI/CD with Auto-Rollback | ✅ Active | R02 |
| Daily Incremental Backups | ✅ Active | R03, R08 |
| Weekly Full Backups | ✅ Active | R03, R08 |
| HTTPS Enforcement | ✅ Active | R06, R09 |
| API Rate Limiting | ✅ Active | R09 |
| Comprehensive Audit Logging | ✅ Active | R01, R07, R10 |
| GDPR Privacy Policy | ✅ Active | R10 |

### Recommended Enhancements

| Priority | Action | Target Risk | Timeline |
|----------|--------|-------------|----------|
| High | Deploy Keycloak HA Cluster | R05 | 2 weeks |
| High | Implement MongoDB replica set | R11 | 2 weeks |
| Medium | Add automatic scheduler fallback | R12 | 1 week |
| Medium | Data quality dashboards | R07 | 3 weeks |
| Low | 3D performance optimization | R13 | 4 weeks |

---

## Final Risk Status Summary

### Risk Distribution Comparison

| Category | Sprint B (Initial) | Sprint C (Final) |
|----------|-------------------|-----------------|
| **Critical (21-25)** | 0 | 0 |
| **High (13-20)** | 8 | 0 |
| **Medium (7-12)** | 2 | 3 |
| **Low (1-6)** | 0 | 10 |
| **Total Risks** | 10 | 13 |

### Key Achievements

- ✅ **100% of High risks** from Sprint B reduced to Medium or Low
- ✅ **90% of original risks** successfully mitigated
- ✅ **3 new risks** identified and classified
- ✅ **0 Critical risks** in final solution

---

## Appendix: Business Continuity Metrics

| Metric | Target | Current Status |
|--------|--------|----------------|
| System Availability | 99.5% | Monitoring active |
| Mean Time to Recovery | < 2 hours | Procedures documented |
| Backup Success Rate | 100% | Automated verification |
| Failed Login Threshold | < 10/hour | Alert configured |
| Data Quality Score | > 95% | Ongoing monitoring |
| Security Incidents | 0 breaches | Continuous monitoring |

---

## References

- ISO 22301: Business Continuity Management
- ISO 27001: Information Security Management
- GDPR Regulation (EU) 2016/679
- Sprint B Risk Assessment (US 3.5.6)

---

**Document End**

*This BIA should be reviewed quarterly and updated when significant system changes occur.*
