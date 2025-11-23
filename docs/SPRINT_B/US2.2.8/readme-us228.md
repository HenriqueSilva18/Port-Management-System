# US2.2.8 - Create/Submit Vessel Visit Notification (Frontend)

## Overview
This document presents the analysis and design views for User Story 2.2.8 in Sprint B, which covers the **frontend implementation** for Shipping Agent Representatives to create and submit vessel visit notifications. The document is organized by architectural levels, showing the system from high-level context down to detailed implementation.

This documentation focuses specifically on the **Angular frontend application** and its interaction with the backend Master Data system.

---

## User Story

**As a Shipping Agent Representative**, I want to create/submit a Vessel Visit Notification, so that the vessel berthing and subsequent (un)loading operations at the port are scheduled and planned in space and timely manner.

### Acceptance Criteria

- The Cargo Manifest data for unloading and/or loading is included.
- The system must validate that referred containers identifiers comply with the ISO 6346:2022 standard.
- Information about the crew (name, citizen id, nationality) might be requested, when necessary, for compliance with security protocols.
- Vessel Visit Notifications might become at an "in progress" status (e.g. cargo information is incomplete) to be further update/completed.
- When completed / ready for asking approval, the agent is required to change its state to "submitted".

---

## Scenario

### User Story Use Case
![US2.2.8 Use Case](diagrams_frontend/other/scenario-us228.png)

---

## Level 1 - System Context

### Logical View
![Level 1 Logical View](../global_diagrams/diagrams/level_1/level_1_logical_view.png)

### Process View

#### Create Vessel Visit Notification
![US2.2.8 SSD Create](diagrams_frontend/level_1_frontend/US2.2.8-SSD-CREATE-FRONTEND.png)

---

## Level 2 - Component Architecture

### Logical View
![Level 2 Logical View](../global_diagrams/diagrams/level_2/level_2_logical_view.png)

### Implementation View
![Level 2 Implementation View](../global_diagrams/diagrams/level_2/level_2_implementation_view.png)

### Process View

#### Create Vessel Visit Notification - Level 2
![US2.2.8 SSD Create - Level 2](diagrams_frontend/level_2_process/US2.2.8-SSD-CREATE-FRONTEND.png)

---

## Level 3 - Detailed Frontend Architecture

### Logical View
![Level 3 Logical View Frontend](../global_diagrams/diagrams/level_3_frontend/level_3_logical_view_frontend.png)

### Implementation View
![Level 3 Implementation View Frontend](../global_diagrams/diagrams/level_3_frontend/level_3_implementation_view_frontend.png)

### Frontend Component Sequence Diagram

#### Create Vessel Visit Notification (Component Level)
![US2.2.8 SD Create - Component Level](diagrams_frontend/level_3_frontend/US2.2.8-SD-CREATE-FRONTEND.png)

---

## Level 4 - Implementation Details

### Frontend Implementation Sequence Diagram

#### Create Vessel Visit Notification (Implementation Level)
![US2.2.8 SD Create - Implementation](diagrams_frontend/level_4_frontend/US2.2.8-SD-CREATE-FRONTEND.png)

---

## Other

### Domain Model Excerpt
![US2.2.8 Domain Model Excerpt](diagrams_frontend/other/domain-model-excerpt-us228.png)

---

## API Endpoints

| Operation | Method | Endpoint | Description |
|-----------|--------|----------|-------------|
| Create Notification | POST | `/api/Notification` | Create a new vessel visit notification |
| Submit Notification | PUT | `/api/Notification/{id}/submit` | Submit notification for approval |
