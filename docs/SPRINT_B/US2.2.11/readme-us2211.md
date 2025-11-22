# US2.2.11 - Register/Manage Staff Members (Frontend)

## Overview
This document presents the analysis and design views for User Story 2.2.11 in Sprint B, which covers the **frontend implementation** for registering, updating, and listing staff members in the Port Management System. The document is organized by architectural levels, showing the system from high-level context down to detailed implementation.

This documentation focuses specifically on the **Angular frontend application** and its interaction with the backend Master Data system.

---

## User Story

**As a Port Authority Officer**, I want to register, update, and list staff members, so that I can properly manage the human resources available at the port, including their contact details and assigned qualifications.

### Acceptance Criteria

- AC1: The system must ensure that the mecanographic number is unique across all staff members.
- AC2: Staff members must be searchable and filterable by mecanographic number, name, and current status.
- AC3: It must be possible to add and remove qualifications from an existing staff member.
- AC4: The system must return an error if an attempt is made to update the mecanographic number of a staff member.

---

## Scenario

### User Story Use Cases
![Sprint B Use Cases](diagrams_frontend/other/scenario-us2211.png)

---

## Level 1 - System Context

### Logical View
![Level 1 Logical View](../global_diagrams/diagrams/level_1/level_1_logical_view.png)

### Process Views

#### Register Staff Member (Create)
![US2.2.11 SSD Create Frontend](diagrams_frontend/level_1_frontend/US2.2.11-SSD-CREATE-FRONTEND.png)

#### List/Search Staff Members
![US2.2.11 SSD List Frontend](diagrams_frontend/level_1_frontend/US2.2.11-SSD-LIST-FRONTEND.png)

#### Update Staff Member
![US2.2.11 SSD Update Frontend](diagrams_frontend/level_1_frontend/US2.2.11-SSD-UPDATE-FRONTEND.png)

---

## Level 2 - Component Architecture

### Logical View
![Level 2 Logical View](../global_diagrams/diagrams/level_2/level_2_logical_view.png)

### Implementation View
![Level 2 Implementation View](../global_diagrams/diagrams/level_2/level_2_implementation_view.png)

### Process Views

#### Register Staff Member (Create) - Level 2
![US2.2.11 SSD Create - Level 2](diagrams_frontend/level_2_process/US2.2.11-SSD-CREATE-FRONTEND.png)

#### List/Search Staff Members - Level 2
![US2.2.11 SSD List - Level 2](diagrams_frontend/level_2_process/US2.2.11-SSD-LIST-FRONTEND.png)

#### Update Staff Member - Level 2
![US2.2.11 SSD Update - Level 2](diagrams_frontend/level_2_process/US2.2.11-SSD-UPDATE-FRONTEND.png)

---

## Level 3 - Detailed Frontend Architecture

### Logical View
![Level 3 Logical View Frontend](../global_diagrams/diagrams/level_3_frontend/level_3_logical_view_frontend.png)

### Implementation View
![Level 3 Implementation View Frontend](../global_diagrams/diagrams/level_3_frontend/level_3_implementation_view_frontend.png)

### Frontend Component Sequence Diagrams

#### Register Staff Member (Component Level)
![US2.2.11 SD Create - Component Level](diagrams_frontend/level_3_frontend/US2.2.11-SD-CREATE-FRONTEND.png)

#### List/Search Staff Members (Component Level)
![US2.2.11 SD List - Component Level](diagrams_frontend/level_3_frontend/US2.2.11-SD-LIST-FRONTEND.png)

#### Update Staff Member (Component Level)
![US2.2.11 SD Update - Component Level](diagrams_frontend/level_3_frontend/US2.2.11-SD-UPDATE-FRONTEND.png)

---

## Level 4 - Implementation Details

### Frontend Implementation Sequence Diagrams

#### Register Staff Member (Implementation Level)
![US2.2.11 SD Create - Implementation](diagrams_frontend/level_4_frontend/US2.2.11-SD-CREATE-FRONTEND.png)

#### List/Search Staff Members (Implementation Level)
![US2.2.11 SD List - Implementation](diagrams_frontend/level_4_frontend/US2.2.11-SD-LIST-FRONTEND.png)

#### Update Staff Member (Implementation Level)
![US2.2.11 SD Update - Implementation](diagrams_frontend/level_4_frontend/US2.2.11-SD-UPDATE-FRONTEND.png)

---

## Other

### Domain Model Excerpt
![US2.2.11 Domain Model Excerpt](diagrams_frontend/other/domain-model-excerpt-us2211.png)

---

## API Endpoints

| Operation | Method | Endpoint | Description |
|-----------|--------|----------|-------------|
| Create | POST | `/api/StaffMember` | Create a new staff member |
| List/Search | GET | `/api/StaffMember/search` | Search staff members with filters |
| Get by Mecanographic Number | GET | `/api/StaffMember/{mecanographicNumber}` | Retrieve a specific staff member |
| Update | PUT | `/api/StaffMember/{mecanographicNumber}` | Update an existing staff member |
| Add Qualification | POST | `/api/StaffMember/{mecanographicNumber}/qualifications` | Add qualification to staff member |
| Remove Qualification | DELETE | `/api/StaffMember/{mecanographicNumber}/qualifications/{qualificationCode}` | Remove qualification from staff member |

---

## Implementation Notes

### Key Features

1. **Unique Mecanographic Number**
   - Validated on creation
   - Immutable after creation (field disabled in update form)
   - Used as primary identifier

2. **Qualification Management**
   - Many-to-many relationship with Qualifications
   - Dynamic add/remove functionality
   - Multi-select component for qualification assignment

3. **Status Management**
   - Dropdown with predefined status values (Active, OnLeave, etc.)
   - Status can be updated at any time

4. **Search and Filter**
   - Filter by mecanographic number
   - Filter by name (partial match)
   - Filter by current status
   - Combined filters supported

### Form Validation

**Create Form:**
- Mecanographic Number: Required, unique
- Name: Required, max length 100
- Email: Required, email format
- Phone Number: Required, phone format
- Current Status: Required, must match enum
- Qualifications: Optional, multi-select

**Update Form:**
- Mecanographic Number: Disabled (immutable)
- Name: Required, max length 100
- Email: Required, email format
- Phone Number: Required, phone format
- Current Status: Required, must match enum
- Qualifications: Managed separately via add/remove actions

### User Feedback

- Success messages after create/update operations
- Error messages for validation failures
- Loading indicators during API calls
- Confirmation dialogs for qualification removal
