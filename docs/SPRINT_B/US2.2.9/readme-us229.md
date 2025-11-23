# US2.2.9 - Update/Complete In-Progress Vessel Visit Notification (Frontend)

## Overview
This document presents the analysis and design views for User Story 2.2.9 in Sprint B, which covers the **frontend implementation** for Shipping Agent Representatives to update and complete vessel visit notifications that are still in progress. The document is organized by architectural levels, showing the system from high-level context down to detailed implementation.

This documentation focuses specifically on the **Angular frontend application** and its interaction with the backend Master Data system.

---

## User Story

**As a Shipping Agent Representative**, I want to change/complete a Vessel Visit Notification while it is still in progress, so that I can correct errors or withdraw requests if necessary.

### Acceptance Criteria

- Status can be maintained "in progress" or changed to "submitted / approval pending" by the representative.
- Only notifications with status "IN_PROGRESS" or "REJECTED" can be updated.
- All validation rules apply to updates (container IDs, crew information, etc.).

---

## Scenario

### User Story Use Case
![US2.2.9 Use Case](diagrams_frontend/other/scenario-us229.png)

---

## Level 1 - System Context

### Logical View
![Level 1 Logical View](../global_diagrams/diagrams/level_1/level_1_logical_view.png)

### Process View

#### Update Vessel Visit Notification
![US2.2.9 SSD Update](diagrams_frontend/level_1_frontend/US2.2.9-SSD-UPDATE-FRONTEND.png)

---

## Level 2 - Component Architecture

### Logical View
![Level 2 Logical View](../global_diagrams/diagrams/level_2/level_2_logical_view.png)

### Implementation View
![Level 2 Implementation View](../global_diagrams/diagrams/level_2/level_2_implementation_view.png)

### Process View

#### Update Vessel Visit Notification - Level 2
![US2.2.9 SSD Update - Level 2](diagrams_frontend/level_2_process/US2.2.9-SSD-UPDATE-FRONTEND.png)

---

## Level 3 - Detailed Frontend Architecture

### Logical View
![Level 3 Logical View Frontend](../global_diagrams/diagrams/level_3_frontend/level_3_logical_view_frontend.png)

### Implementation View
![Level 3 Implementation View Frontend](../global_diagrams/diagrams/level_3_frontend/level_3_implementation_view_frontend.png)

### Frontend Component Sequence Diagram

#### Update Vessel Visit Notification (Component Level)
![US2.2.9 SD Update - Component Level](diagrams_frontend/level_3_frontend/US2.2.9-SD-UPDATE-FRONTEND.png)

---

## Level 4 - Implementation Details

### Frontend Implementation Sequence Diagram

#### Update Vessel Visit Notification (Implementation Level)
![US2.2.9 SD Update - Implementation](diagrams_frontend/level_4_frontend/US2.2.9-SD-UPDATE-FRONTEND.png)

---

## Other

### Domain Model Excerpt
![US2.2.9 Domain Model Excerpt](diagrams_frontend/other/domain-model-excerpt-us229.png)

---

## API Endpoints

| Operation | Method | Endpoint | Description |
|-----------|--------|----------|-------------|
| Get Notification | GET | `/api/Notification/{id}` | Retrieve a specific notification |
| Update Notification | PUT | `/api/Notification/{id}` | Update an in-progress notification |
| Submit Notification | PUT | `/api/Notification/{id}/submit` | Submit notification for approval |
