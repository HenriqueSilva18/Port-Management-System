# US2.2.3 - Create/Update/List Docks (Frontend)

## Overview
This document presents the analysis and design views for User Story 2.2.3 in Sprint B, which covers the **frontend implementation** for creating, updating, and listing docks in the Port Management System. The document is organized by architectural levels, showing the system from high-level context down to detailed implementation.

This documentation focuses specifically on the **Angular frontend application** and its interaction with the backend Master Data system.

---

## Scenario

### User Story Use Cases
![Sprint B Use Cases](diagrams_frontend/other/scenario-us223.png)

---

## Level 1 - System Context

### Logical View
![Level 1 Logical View](../global_diagrams/diagrams/level_1/level_1_logical_view.png)

### Process Views

#### Create Dock
![US2.2.3 SSD Create Frontend](diagrams_frontend/level_1_frontend/US2.2.3-SSD-CREATE-FRONTEND.png)

#### List/Search Docks
![US2.2.3 SSD List Frontend](diagrams_frontend/level_1_frontend/US2.2.3-SSD-LIST-FRONTEND.png)

#### Update Dock
![US2.2.3 SSD Update Frontend](diagrams_frontend/level_1_frontend/US2.2.3-SSD-UPDATE-FRONTEND.png)

---

## Level 2 - Component Architecture

### Logical View
![Level 2 Logical View](../global_diagrams/diagrams/level_2/level_2_logical_view.png)

### Implementation View
![Level 2 Implementation View](../global_diagrams/diagrams/level_2/level_2_implementation_view.png)

### Process Views

#### Create Dock
![US2.2.3 SSD Create - Level 2](diagrams_frontend/level_2_frontend/US2.2.3-SSD-CREATE-FRONTEND.png)

#### List/Search Docks
![US2.2.3 SSD List - Level 2](diagrams_frontend/level_2_frontend/US2.2.3-SSD-LIST-FRONTEND.png)

#### Update Dock
![US2.2.3 SSD Update - Level 2](diagrams_frontend/level_2_frontend/US2.2.3-SSD-UPDATE-FRONTEND.png)

---

## Level 3 - Detailed Frontend Architecture

### Logical View
![Level 3 Logical View Frontend](../global_diagrams/diagrams/level_3_frontend/level_3_logical_view_frontend.png)

### Implementation View
![Level 3 Implementation View Frontend](../global_diagrams/diagrams/level_3_frontend/level_3_implementation_view_frontend.png)

### Frontend Component Sequence Diagrams

#### Create Dock (Component Level)
![US2.2.3 SD Create - Component Level](diagrams_frontend/level_3_frontend/US2.2.3-SD-CREATE-FRONTEND.png)

#### List/Search Docks (Component Level)
![US2.2.3 SD List - Component Level](diagrams_frontend/level_3_frontend/US2.2.3-SD-LIST-FRONTEND.png)

#### Update Dock (Component Level)
![US2.2.3 SD Update - Component Level](diagrams_frontend/level_3_frontend/US2.2.3-SD-UPDATE-FRONTEND.png)

---

## Level 4 - Implementation Details

### Frontend Implementation Sequence Diagrams

#### Create Dock (Implementation Level)
![US2.2.3 SD Create - Implementation](diagrams_frontend/level_4_frontend/US2.2.3-SD-CREATE-FRONTEND.png)

#### List/Search Docks (Implementation Level)
![US2.2.3 SD List - Implementation](diagrams_frontend/level_4_frontend/US2.2.3-SD-LIST-FRONTEND.png)

#### Update Dock (Implementation Level)
![US2.2.3 SD Update - Implementation](diagrams_frontend/level_4_frontend/US2.2.3-SD-UPDATE-FRONTEND.png)

---

## Other

### Domain Model Excerpt
![US2.2.3 Domain Model Excerpt](diagrams_frontend/other/domain-model-excerpt-us223.png)

---

## API Endpoints

| Operation | Method | Endpoint | Description |
|-----------|--------|----------|-------------|
| Create | POST | `/api/Dock` | Create a new dock |
| List | GET | `/api/Dock` | Retrieve all docks |
| Get by ID | GET | `/api/Dock/{id}` | Retrieve a specific dock by ID |
| Update | PUT | `/api/Dock/{id}` | Update an existing dock |

