# US2.2.12 - Register/Update/Deactivate Physical Resources (Frontend)

## Overview
This document presents the analysis and design views for User Story 2.2.12 in Sprint B, which covers the **frontend implementation** for registering, updating, and deactivating physical resources in the Port Management System. The document is organized by architectural levels, showing the system from high-level context down to detailed implementation.

This documentation focuses specifically on the **Angular frontend application** and its interaction with the backend Master Data system.

---

## Scenario

### User Story Use Cases
![Sprint B Use Cases](diagrams_frontend/other/scenario-us2212.png)

---

## Level 1 - System Context

### Logical View
![Level 1 Logical View](../global_diagrams/diagrams/level_1/level_1_logical_view.png)

### Process Views

#### Register Physical Resource
![US2.2.12 SSD Register Frontend](diagrams_frontend/level_1_frontend/US2.2.12-SSD-REGISTER-FRONTEND.png)

#### List/Search Physical Resources
![US2.2.12 SSD List Frontend](diagrams_frontend/level_1_frontend/US2.2.12-SSD-LIST-FRONTEND.png)

#### Update Physical Resource
![US2.2.12 SSD Update Frontend](diagrams_frontend/level_1_frontend/US2.2.12-SSD-UPDATE-FRONTEND.png)

#### Deactivate Physical Resource
![US2.2.12 SSD Deactivate Frontend](diagrams_frontend/level_1_frontend/US2.2.12-SSD-DEACTIVATE-FRONTEND.png)

#### View Resource Status History
![US2.2.12 SSD History Frontend](diagrams_frontend/level_1_frontend/US2.2.12-SSD-HISTORY-FRONTEND.png)

---

## Level 2 - Component Architecture

### Logical View
![Level 2 Logical View](../global_diagrams/diagrams/level_2/level_2_logical_view.png)

### Implementation View
![Level 2 Implementation View](../global_diagrams/diagrams/level_2/level_2_implementation_view.png)

### Process Views

#### Register Physical Resource
![US2.2.12 SSD Register - Level 2](diagrams_frontend/level_2_frontend/US2.2.12-SSD-REGISTER-FRONTEND.png)

#### List/Search Physical Resources
![US2.2.12 SSD List - Level 2](diagrams_frontend/level_2_frontend/US2.2.12-SSD-LIST-FRONTEND.png)

#### Update Physical Resource
![US2.2.12 SSD Update - Level 2](diagrams_frontend/level_2_frontend/US2.2.12-SSD-UPDATE-FRONTEND.png)

#### Deactivate Physical Resource
![US2.2.12 SSD Deactivate - Level 2](diagrams_frontend/level_2_frontend/US2.2.12-SSD-DEACTIVATE-FRONTEND.png)

#### View Resource Status History
![US2.2.12 SSD History - Level 2](diagrams_frontend/level_2_frontend/US2.2.12-SSD-HISTORY-FRONTEND.png)

---

## Level 3 - Detailed Frontend Architecture

### Logical View
![Level 3 Logical View Frontend](../global_diagrams/diagrams/level_3_frontend/level_3_logical_view_frontend.png)

### Implementation View
![Level 3 Implementation View Frontend](../global_diagrams/diagrams/level_3_frontend/level_3_implementation_view_frontend.png)

### Frontend Component Sequence Diagrams

#### Register Physical Resource (Component Level)
![US2.2.12 SD Register - Component Level](diagrams_frontend/level_3_frontend/US2.2.12-SD-REGISTER-FRONTEND.png)

#### List/Search Physical Resources (Component Level)
![US2.2.12 SD List - Component Level](diagrams_frontend/level_3_frontend/US2.2.12-SD-LIST-FRONTEND.png)

#### Update Physical Resource (Component Level)
![US2.2.12 SD Update - Component Level](diagrams_frontend/level_3_frontend/US2.2.12-SD-UPDATE-FRONTEND.png)

#### Deactivate Physical Resource (Component Level)
![US2.2.12 SD Deactivate - Component Level](diagrams_frontend/level_3_frontend/US2.2.12-SD-DEACTIVATE-FRONTEND.png)

#### View Resource Status History (Component Level)
![US2.2.12 SD History - Component Level](diagrams_frontend/level_3_frontend/US2.2.12-SD-HISTORY-FRONTEND.png)

---

## Level 4 - Implementation Details

### Frontend Implementation Sequence Diagrams

#### Register Physical Resource (Implementation Level)
![US2.2.12 SD Register - Implementation](diagrams_frontend/level_4_frontend/US2.2.12-SD-REGISTER-FRONTEND.png)

#### List/Search Physical Resources (Implementation Level)
![US2.2.12 SD List - Implementation](diagrams_frontend/level_4_frontend/US2.2.12-SD-LIST-FRONTEND.png)

#### Update Physical Resource (Implementation Level)
![US2.2.12 SD Update - Implementation](diagrams_frontend/level_4_frontend/US2.2.12-SD-UPDATE-FRONTEND.png)

#### Deactivate Physical Resource (Implementation Level)
![US2.2.12 SD Deactivate - Implementation](diagrams_frontend/level_4_frontend/US2.2.12-SD-DEACTIVATE-FRONTEND.png)

#### View Resource Status History (Implementation Level)
![US2.2.12 SD History - Implementation](diagrams_frontend/level_4_frontend/US2.2.12-SD-HISTORY-FRONTEND.png)

---

## Other

### Domain Model Excerpt
![US2.2.12 Domain Model Excerpt](diagrams_frontend/other/domain-model-excerpt-us2212.png)

---

## API Endpoints

| Operation | Method | Endpoint | Description |
|-----------|--------|----------|-------------|
| Register | POST | `/api/PhysicalResource` | Register a new physical resource |
| List | GET | `/api/PhysicalResource` | Retrieve all physical resources |
| Get by Code | GET | `/api/PhysicalResource/{code}` | Retrieve a specific resource by code |
| Update | PUT | `/api/PhysicalResource/{code}` | Update an existing physical resource |
| Deactivate | PATCH | `/api/PhysicalResource/{code}/deactivate` | Deactivate a physical resource |
| Get History | GET | `/api/PhysicalResource/{code}/history` | Retrieve status history for a resource |
