# US4.1.6 - List Operation Plans

## Overview
This document presents the analysis and design views for User Story 4.1.6 in Sprint C, which covers the **Listing of Operation Plans** in the Port Management System. The document is organized by architectural levels, showing the system from high-level context down to detailed implementation.

As a Logistics Operator, I want to query, for a given period, the total
allocation time of a specific resource (e.g., crane, dock, or staff), so that I
can assess resource utilization and workload distribution.

This functionality allows the Logistics Operator to view existing operation plans, filtering them by various criteria to manage port operations effectively.

---

## Scenario

### User Story Use Cases
![US4.1.6 Scenario](other_diagrams/US4_1_6_SCENARIO.png)

*Note: The actual diagrams are provided as .puml files in the respective directories.*

---

## Level 1 - System Context

### Process Views

#### List Operation Plans
![US4.1.6 SSD List](diagrams_oem_backend/level_1/US4_1_6_SSD_LIST.png)

---

## Level 2 - Component Architecture

### Process Views

#### List Operation Plans
![US4.1.6 SD List - Level 2](diagrams_oem_backend/level_2/US4_1_6_SD_LIST_LEVEL2.png)

---

## Level 3 - Detailed Architecture

### Frontend Component Sequence Diagrams

#### List Operation Plans (Frontend)
![US4.1.6 SD List - Frontend Level 3](diagrams_frontend/level_3_frontend/US4_1_6_SD_LIST_FRONTEND_LEVEL3.png)

### Backend Component Sequence Diagrams

#### List Operation Plans (Backend)
![US4.1.6 SD List - Backend Level 3](diagrams_oem_backend/level_3/US4_1_6_SD_LIST_BACKEND_LEVEL3.png)

---

## Level 4 - Implementation Details

### Frontend Implementation Sequence Diagrams

#### List Operation Plans (Frontend Implementation)
![US4.1.6 SD List - Frontend Level 4](diagrams_frontend/level_4_frontend/US4_1_6_SD_LIST_FRONTEND_LEVEL4.png)

### Backend Implementation Sequence Diagrams

#### List Operation Plans (Backend Implementation)
![US4.1.6 SD List - Backend Level 4](diagrams_oem_backend/level_4/US4_1_6_SD_LIST_BACKEND_LEVEL4.png)

---
## Other

### Domain Model Excerpt
![US4.1.6 Domain Model Excerpt](other_diagrams/US4_1_6_DOMAIN_EXCERPT.png)

---