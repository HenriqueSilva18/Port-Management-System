# US2.2.2 - Create/Update/Search Vessel Records (Frontend)

## Overview
This document presents the analysis and design views for User Story 2.2.2 in Sprint B, which covers the **frontend implementation** for creating, updating, and searching vessel records in the Port Management System. The document is organized by architectural levels, showing the system from high-level context down to detailed implementation.

This documentation focuses specifically on the **Angular frontend application** and its interaction with the backend Master Data system.

---

## User Story

**As a Port Authority Officer, I want to create and update vessel records, so that valid vessels can be referenced in visit notifications.**

### Acceptance Criteria
- Each vessel record must include key attributes such as IMO number, vessel name, vessel type and operator/owner.
- The system must validate that the IMO number follows the official format (seven digits with a check digit), otherwise reject it.
- Vessel records must be searchable by IMO number, name, or operator.

---

## Scenario

### User Story Use Cases
![Sprint B Use Cases](diagrams_frontend/other/scenario-us222.png)

---

## Level 1 - System Context

### Logical View
![Level 1 Logical View](../global_diagrams/diagrams/level_1/level_1_logical_view.png)

### Process Views

#### Create Vessel
![US2.2.2 SSD Create Frontend](diagrams_frontend/level_1_frontend/US2_2_2_SSD_CREATE_FRONTEND.png)

#### Search Vessels
![US2.2.2 SSD Search Frontend](diagrams_frontend/level_1_frontend/US2_2_2_SSD_SEARCH_FRONTEND.png)

#### Update Vessel
![US2.2.2 SSD Update Frontend](diagrams_frontend/level_1_frontend/US2_2_2_SSD_UPDATE_FRONTEND.png)

---

## Level 2 - Component Architecture

### Logical View
![Level 2 Logical View](../global_diagrams/diagrams/level_2/level_2_logical_view.png)

### Implementation View
![Level 2 Implementation View](../global_diagrams/diagrams/level_2/level_2_implementation_view.png)

### Process Views

#### Create Vessel
![US2.2.2 SSD Create - Level 2](diagrams_frontend/level_2_frontend/US2_2_2_SSD_CREATE_FRONTEND.png)

#### Search Vessels
![US2.2.2 SSD Search - Level 2](diagrams_frontend/level_2_frontend/US2_2_2_SSD_SEARCH_FRONTEND.png)

#### Update Vessel
![US2.2.2 SSD Update - Level 2](diagrams_frontend/level_2_frontend/US2_2_2_SSD_UPDATE_FRONTEND.png)

---

## Level 3 - Detailed Frontend Architecture

### Logical View
![Level 3 Logical View Frontend](../global_diagrams/diagrams/level_3_frontend/level_3_logical_view_frontend.png)

### Implementation View
![Level 3 Implementation View Frontend](../global_diagrams/diagrams/level_3_frontend/level_3_implementation_view_frontend.png)

### Frontend Component Sequence Diagrams

#### Create Vessel (Component Level)
![US2.2.2 SD Create - Component Level](diagrams_frontend/level_3_frontend/US2_2_2_SD_CREATE_FRONTEND.png)

#### Search Vessels (Component Level)
![US2.2.2 SD Search - Component Level](diagrams_frontend/level_3_frontend/US2_2_2_SD_SEARCH_FRONTEND.png)

#### Update Vessel (Component Level)
![US2.2.2 SD Update - Component Level](diagrams_frontend/level_3_frontend/US2_2_2_SD_UPDATE_FRONTEND.png)

---

## Level 4 - Implementation Details

### Frontend Implementation Sequence Diagrams

#### Create Vessel (Implementation Level)
![US2.2.2 SD Create - Implementation](diagrams_frontend/level_4_frontend/US2_2_2_SD_CREATE_FRONTEND.png)

#### Search Vessels (Implementation Level)
![US2.2.2 SD Search - Implementation](diagrams_frontend/level_4_frontend/US2_2_2_SD_SEARCH_FRONTEND.png)

#### Update Vessel (Implementation Level)
![US2.2.2 SD Update - Implementation](diagrams_frontend/level_4_frontend/US2_2_2_SD_UPDATE_FRONTEND.png)

---

## API Endpoints

| Operation | Method | Endpoint | Description |
|-----------|--------|----------|-------------|
| Register | POST | `/api/Vessel` | Register a new vessel |
| Search | GET | `/api/Vessel?search={criteria}` | Search vessels by IMO number, name, or operator |
| Get by IMO | GET | `/api/Vessel/{imoNumber}` | Retrieve a specific vessel by IMO number |
| Update | PUT | `/api/Vessel/{imoNumber}` | Update an existing vessel |

---