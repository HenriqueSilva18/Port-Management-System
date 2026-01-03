# US4.1.3 - Search and List Operation Plans

## Overview
This document presents the analysis and design views for User Story 4.1.3 in Sprint C, which covers **Searching and Listing Operation Plans** in the Port Management System. The document is organized by architectural levels, showing the system from high-level context down to detailed implementation.

As a Logistics Operator, I want to search and list Operation Plans for a given day or period, so that I can quickly review all scheduled activities within that timeframe.

This documentation covers both the **Angular Frontend** (OperationPlansListComponent) and the **OEM Backend** (Operation Plan Search API).

---

## Acceptance Criteria

1. The REST API must support querying Operation Plans by date range and/or vessel identifier.
2. The SPA must provide a searchable and filterable table showing plan summaries (e.g., vessel, dock, start/end time, assigned resources).
3. Results must be sortable (e.g., by start time, vessel name, or expected delay).

---

## Scenario

### User Story Use Cases
![US4.1.3 Scenario](other_diagrams/US4.1.3-SCENARIO.png)

---

## Level 1 - System Context

### Process Views

#### Search Operation Plans (System Sequence Diagram)
![US4.1.3 SSD Search](diagrams_oem_backend/level_1/US4.1.3-SSD-SEARCH-OPERATION-PLANS.png)

---

## Level 2 - Component Architecture

### Process Views

#### Search Operation Plans
![US4.1.3 SD Search - Level 2](diagrams_oem_backend/level_2/US4.1.3-SD-SEARCH-OPERATION-PLANS.png)

---

## Level 3 - Detailed Architecture

### Frontend Component Sequence Diagrams

#### Search and List Operation Plans (Frontend)
![US4.1.3 SD Search - Frontend Level 3](diagrams_frontend/level_3_frontend/US4.1.3-SD-SEARCH-FRONTEND.png)

### Backend Component Sequence Diagrams

#### Search Operation Plans (Backend)
![US4.1.3 SD Search - Backend Level 3](diagrams_oem_backend/level_3/US4.1.3-SD-SEARCH-OPERATION-PLANS.png)

---

## Level 4 - Implementation Details

### Frontend Implementation Sequence Diagrams

#### Search and List Operation Plans (Frontend Implementation)
![US4.1.3 SD Search - Frontend Level 4](diagrams_frontend/level_4_frontend/US4.1.3-SD-SEARCH-FRONTEND.png)

### Backend Implementation Sequence Diagrams

#### Search Operation Plans (Backend Implementation)
![US4.1.3 SD Search - Backend Level 4](diagrams_oem_backend/level_4/US4.1.3-SD-SEARCH-OPERATION-PLANS.png)

---

## Other

### Domain Model Excerpt
![US4.1.3 Domain Model Excerpt](other_diagrams/US4.1.3-DOMAIN-EXCERPT.png)

---
