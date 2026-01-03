# US4.1.8 - Update VVE with Actual Berth Time and Dock Used

## Overview
This document presents the analysis and design views for User Story 4.1.8 in Sprint C, which covers **Updating an In-Progress VVE with Actual Berth Time and Dock Used** in the Port Management System. The document is organized by architectural levels, showing the system from high-level context down to detailed implementation.

As a Logistics Operator, I want to update an in-progress VVE with the actual berth time and dock used, so that discrepancies from the planned dock assignment are recorded.

This documentation covers both the **Angular Frontend** (UpdateBerthInfoDialog) and the **OEM Backend** (VVE Berth Info Update & Discrepancy Logging).

---

## Acceptance Criteria

1. The REST API must support update of berth time and dock ID.
2. If the assigned dock differs from the planned one, a warning or note must be automatically added.
3. All updates must be timestamped and logged for auditability.

---

## Scenario

### User Story Use Cases
![US4.1.8 Scenario](other_diagrams/US4.1.8-SCENARIO.png)

---

## Level 1 - System Context

### Process Views

#### Update VVE with Actual Berth Time and Dock
![US4.1.8 SSD Update](diagrams_oem_backend/level_1/US4.1.8-SSD-UPDATE-VVE-BERTH-INFO.png)

---

## Level 2 - Component Architecture

### Process Views

#### Update VVE with Actual Berth Time and Dock
![US4.1.8 SD Update - Level 2](diagrams_oem_backend/level_2/US4.1.8-SD-UPDATE-VVE-BERTH-INFO.png)

---

## Level 3 - Detailed Architecture

### Frontend Component Sequence Diagrams

#### Update VVE Berth Info (Frontend)
![US4.1.8 SD Update - Frontend Level 3](diagrams_frontend/level_3_frontend/US4.1.8-SD-UPDATE-FRONTEND.png)

### Backend Component Sequence Diagrams

#### Update VVE Berth Info (Backend)
![US4.1.8 SD Update - Backend Level 3](diagrams_oem_backend/level_3/US4.1.8-SD-UPDATE-VVE-BERTH-INFO.png)

---

## Level 4 - Implementation Details

### Frontend Implementation Sequence Diagrams

#### Update VVE Berth Info (Frontend Implementation)
![US4.1.8 SD Update - Frontend Level 4](diagrams_frontend/level_4_frontend/US4.1.8-SD-UPDATE-FRONTEND.png)

### Backend Implementation Sequence Diagrams

#### Update VVE Berth Info (Backend Implementation)
![US4.1.8 SD Update - Backend Level 4](diagrams_oem_backend/level_4/US4.1.8-SD-UPDATE-VVE-BERTH-INFO.png)

---

## Other

### Domain Model Excerpt
![US4.1.8 Domain Model Excerpt](other_diagrams/US4.1.8-DOMAIN-EXCERPT.png)

---
