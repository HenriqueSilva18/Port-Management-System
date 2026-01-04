# US4.1.11 - Complete Vessel Visit Execution

## Overview
This document presents the analysis and design views for User Story 4.1.11 in Sprint C, which covers the **Completion of a Vessel Visit Execution** in the Port Management System. The document is organized by architectural levels, showing the system from high-level context down to detailed implementation.

As a Logistics Operator, I want to mark a VVE as completed by recording the vessel’s unberth time and port departure time, so that the visit lifecycle is correctly closed and operational statistics can be derived.

This documentation covers both the **Angular Frontend** (Logistics Operator interaction) and the **OEM Backend** (Completion logic and persistence).

---

## Acceptance Criteria

1. The SPA must provide an option to mark a VVE as “Completed.”
2.   To complete a VVE, the following information must be recorded:
   • Actual unberth time (when the vessel leaves the dock).
   • Actual port departure time (when the vessel exits port limits).
3.   Completion is only allowed if all associated cargo operations are recorded as finished.
4.   Once completed, the VVE becomes read-only, except for authorized corrections by admin users.
5.   The action must be logged (timestamp, user, any changes made) for audit purposes.
---

## Scenario

### User Story Use Cases
![US4.1.11 Scenario](other_diagrams/US4_1_11_SCENARIO.png)

*Note: The actual diagrams are provided as .puml files in the respective directories.*

---

## Level 1 - System Context

### Process Views

#### Complete Vessel Visit Execution
![US4.1.11 SSD Complete](diagrams_oem_backend/level_1/US4_1_11_SSD_COMPLETE.png)

---

## Level 2 - Component Architecture

### Process Views

#### Complete Vessel Visit Execution
![US4.1.11 SD Complete - Level 2](diagrams_oem_backend/level_2/US4_1_11_SD_COMPLETE_LEVEL2.png)

---

## Level 3 - Detailed Architecture

### Frontend Component Sequence Diagrams

#### Complete Vessel Visit Execution (Frontend)
![US4.1.11 SD Complete - Frontend Level 3](diagrams_frontend/level_3_frontend/US4_1_11_SD_COMPLETE_FRONTEND_LEVEL3.png)

### Backend Component Sequence Diagrams

#### Complete Vessel Visit Execution (Backend)
![US4.1.11 SD Complete - Backend Level 3](diagrams_oem_backend/level_3/US4_1_11_SD_COMPLETE_BACKEND_LEVEL3.png)

---

## Level 4 - Implementation Details

### Frontend Implementation Sequence Diagrams

#### Complete Vessel Visit Execution (Frontend Implementation)
![US4.1.11 SD Complete - Frontend Level 4](diagrams_frontend/level_4_frontend/US4_1_11_SD_COMPLETE_FRONTEND_LEVEL4.png)

### Backend Implementation Sequence Diagrams

#### Complete Vessel Visit Execution (Backend Implementation)
![US4.1.11 SD Complete - Backend Level 4](diagrams_oem_backend/level_4/US4_1_11_SD_COMPLETE_BACKEND_LEVEL4.png)

---
## Other

### Domain Model Excerpt
![US4.1.10 Domain Model Excerpt](other_diagrams/US4_1_11_DOMAIN_EXCERPT.png)

---

