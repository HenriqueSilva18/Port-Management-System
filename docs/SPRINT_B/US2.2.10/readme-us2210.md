# US2.2.10 - View Vessel Visit Notification Status (Frontend)

## Overview
This document prs the analysis and design views for User Story 2.2.10 in Sprint B, which covers the **frontend implementation** for Shipping Agent Representatives to view the status of all their submitted vessel visit notifications. The document is organized by architectural levels, showing the system from high-level context down to detailed implementation.

This documentation focuses specifically on the **Angular frontend application** and its interaction with the backend Master Data system.

---

## User Story

**As a Shipping Agent Representative**, I want to view the status of all my submitted Vessel Visit Notifications (in progress, pending, approved with current dock assignment, or rejected with reason), so that I am always informed about the decisions of the Port Authority.

### Acceptance Criteria

- The Shipping Agent Representative may also view the status of Vessel Visit Notifications submitted by other representatives working for the same shipping agent organization.
- Vessel Visit Notifications must be searchable and filterable by vessel, status, representative and time.
- Approved notifications display the assigned dock.
- Rejected notifications display the rejection reason.
- Decision history is visible for audit purposes.

---

## Scenario

### User Story Use Case
![US2.2.10 Use Case](diagrams_frontend/other/scenario-us2210.png)

---

## Level 1 - System Context

### Logical View
![Level 1 Logical View](../global_diagrams/diagrams/level_1/level_1_logical_view.png)

### Process View

#### View Notification Status
![US2.2.10 SSD List](diagrams_frontend/level_1_frontend/US2.2.10-SSD-LIST-FRONTEND.png)

---

## Level 2 - Component Architecture

### Logical View
![Level 2 Logical View](../global_diagrams/diagrams/level_2/level_2_logical_view.png)

### Implementation View
![Level 2 Implementation View](../global_diagrams/diagrams/level_2/level_2_implementation_view.png)

### Process View

#### View Notification Status - Level 2
![US2.2.10 SSD List - Level 2](diagrams_frontend/level_2_process/US2.2.10-SSD-LIST-FRONTEND.png)

---

## Level 3 - Detailed Frontend Architecture

### Logical View
![Level 3 Logical View Frontend](../global_diagrams/diagrams/level_3_frontend/level_3_logical_view_frontend.png)

### Implementation View
![Level 3 Implementation View Frontend](../global_diagrams/diagrams/level_3_frontend/level_3_implementation_view_frontend.png)

### Frontend Component Sequence Diagram

#### View Notification Status (Component Level)
![US2.2.10 SD List - Component Level](diagrams_frontend/level_3_frontend/US2.2.10-SD-LIST-FRONTEND.png)

---

## Level 4 - Implementation Details

### Frontend Implementation Sequence Diagram

#### View Notification Status (Implementation Level)
![US2.2.10 SD List - Implementation](diagrams_frontend/level_4_frontend/US2.2.10-SD-LIST-FRONTEND.png)

---

## Other

### Domain Model Excerpt
![US2.2.10 Domain Model Excerpt](diagrams_frontend/other/domain-model-excerpt-us2210.png)

---

## API Endpoints

| Operation | Method | Endpoint | Description |
|-----------|--------|----------|-------------|
| List by Organization | GET | `/api/Notification/organization/{orgId}` | Get all notifications for an organization |
| Get Notification | GET | `/api/Notification/{id}` | Retrieve a specific notification |
| Search Notifications | GET | `/api/Notification/search` | Search notifications with filters |

