# US2.2.13 - Register/Update Qualifications (Frontend)

## Overview
This document presents the analysis and design views for User Story 2.2.13 in Sprint B, which covers the **frontend implementation** for registering and updating qualifications in the Port Management System. The document is organized by architectural levels, showing the system from high-level context down to detailed implementation.

This documentation focuses specifically on the **Angular frontend application** and its interaction with the backend Master Data system.

---

## Scenario

### User Story Use Cases
![Sprint B Use Cases](diagrams_frontend/other/scenario-us2213.png)

---

## Level 1 - System Context

### Logical View
![Level 1 Logical View](../global_diagrams/diagrams/level_1/level_1_logical_view.png)

### Process Views

#### Create Qualification
![US2.2.13 SSD Create Frontend](diagrams_frontend/level_1_frontend/US2.2.13-SSD-CREATE-FRONTEND.png)

#### List/Search Qualifications
![US2.2.13 SSD List Frontend](diagrams_frontend/level_1_frontend/US2.2.13-SSD-LIST-FRONTEND.png)

#### Update Qualification
![US2.2.13 SSD Update Frontend](diagrams_frontend/level_1_frontend/US2.2.13-SSD-UPDATE-FRONTEND.png)

---

## Level 2 - Component Architecture

### Logical View
![Level 2 Logical View](../global_diagrams/diagrams/level_2/level_2_logical_view.png)

### Implementation View
![Level 2 Implementation View](../global_diagrams/diagrams/level_2/level_2_implementation_view.png)

### Process Views

#### Create Qualification
![US2.2.13 SSD Create - Level 2](diagrams_frontend/level_2_frontend/US2.2.13-SSD-CREATE-FRONTEND.png)

#### List/Search Qualifications
![US2.2.13 SSD List - Level 2](diagrams_frontend/level_2_frontend/US2.2.13-SSD-LIST-FRONTEND.png)

#### Update Qualification
![US2.2.13 SSD Update - Level 2](diagrams_frontend/level_2_frontend/US2.2.13-SSD-UPDATE-FRONTEND.png)

---

## Level 3 - Detailed Frontend Architecture

### Logical View
![Level 3 Logical View Frontend](../global_diagrams/diagrams/level_3_frontend/level_3_logical_view_frontend.png)

### Implementation View
![Level 3 Implementation View Frontend](../global_diagrams/diagrams/level_3_frontend/level_3_implementation_view_frontend.png)

### Frontend Component Sequence Diagrams

#### Create Qualification (Component Level)
![US2.2.13 SD Create - Component Level](diagrams_frontend/level_3_frontend/US2.2.13-SD-CREATE-FRONTEND.png)

#### List/Search Qualifications (Component Level)
![US2.2.13 SD List - Component Level](diagrams_frontend/level_3_frontend/US2.2.13-SD-LIST-FRONTEND.png)

#### Update Qualification (Component Level)
![US2.2.13 SD Update - Component Level](diagrams_frontend/level_3_frontend/US2.2.13-SD-UPDATE-FRONTEND.png)

---

## Level 4 - Implementation Details

### Frontend Implementation Sequence Diagrams

#### Create Qualification (Implementation Level)
![US2.2.13 SD Create - Implementation](diagrams_frontend/level_4_frontend/US2.2.13-SD-CREATE-FRONTEND.png)

#### List/Search Qualifications (Implementation Level)
![US2.2.13 SD List - Implementation](diagrams_frontend/level_4_frontend/US2.2.13-SD-LIST-FRONTEND.png)

#### Update Qualification (Implementation Level)
![US2.2.13 SD Update - Implementation](diagrams_frontend/level_4_frontend/US2.2.13-SD-UPDATE-FRONTEND.png)

---

## Other

### Domain Model Excerpt
![US2.2.13 Domain Model Excerpt](diagrams_frontend/other/domain-model-excerpt-us2213.png)

---

## API Endpoints

| Operation | Method | Endpoint | Description |
|-----------|--------|----------|-------------|
| Create | POST | `/api/Qualification` | Create a new qualification |
| List | GET | `/api/Qualification` | Retrieve all qualifications |
| Get by Code | GET | `/api/Qualification/{code}` | Retrieve a specific qualification by code |
| Update | PUT | `/api/Qualification/{code}` | Update an existing qualification |
