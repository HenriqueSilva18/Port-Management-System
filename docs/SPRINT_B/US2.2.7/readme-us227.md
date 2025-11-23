# US2.2.7 - Review and Approve/Reject Vessel Visit Notifications (Frontend)

## Overv
his document presents the analysis and design views for User Story 2.2.7 in Sprint B, which covers the **frontend implementation** for Port Authority Officers to review pending vessel visit notifications and approve or reject them. The document is organized by architectural levels, showing the system from high-level context down to detailed implementation.

This documentation focuses specifically on the **Angular frontend application** and its interaction with the backend Master Data system.

---

## User Story

**As a Port Authority Officer**, I want to review pending Vessel Visit Notifications and approve or reject them, so that docking schedules remain under port control.

### Acceptance Criteria

- When a notification is approved, the officer must assign a (temporarily) dock on which the vessel should berth.
- When a notification is rejected, the officer must provide a reason for rejection (e.g., information is missing).
- If rejected, the shipping agent representative might review/update the notification for further new decision.
- All decisions (approve/reject) must be logged with timestamp, officer ID, and decision outcome for auditing purposes.

---

## Scenario

### User Story Use Case
![US2.2.7 Use Case](diagrams_frontend/other/scenario-us227.png)

---

## Level 1 - System Context

### Logical View
![Level 1 Logical View](../global_diagrams/diagrams/level_1/level_1_logical_view.png)

### Process View

#### Review Pending Notifications
![US2.2.7 SSD Review](diagrams_frontend/level_1_frontend/US2.2.7-SSD-REVIEW-FRONTEND.png)

---

## Level 2 - Component Architecture

### Logical View
![Level 2 Logical View](../global_diagrams/diagrams/level_2/level_2_logical_view.png)

### Implementation View
![Level 2 Implementation View](../global_diagrams/diagrams/level_2/level_2_implementation_view.png)

### Process View

#### Review Pending Notifications - Level 2
![US2.2.7 SSD Review - Level 2](diagrams_frontend/level_2_process/US2.2.7-SSD-REVIEW-FRONTEND.png)

---

## Level 3 - Detailed Frontend Architecture

### Logical View
![Level 3 Logical View Frontend](../global_diagrams/diagrams/level_3_frontend/level_3_logical_view_frontend.png)

### Implementation View
![Level 3 Implementation View Frontend](../global_diagrams/diagrams/level_3_frontend/level_3_implementation_view_frontend.png)

### Frontend Component Sequence Diagram

#### Review and Approve/Reject Notification (Component Level)
![US2.2.7 SD Review - Component Level](diagrams_frontend/level_3_frontend/US2.2.7-SD-REVIEW-FRONTEND.png)

---

## Level 4 - Implementation Details

### Frontend Implementation Sequence Diagram

#### Review and Approve/Reject Notification (Implementation Level)
![US2.2.7 SD Review - Implementation](diagrams_frontend/level_4_frontend/US2.2.7-SD-REVIEW-FRONTEND.png)

---

## Other

### Domain Model Excerpt
![US2.2.7 Domain Model Excerpt](diagrams_frontend/other/domain-model-excerpt-us227.png)

---

## API Endpoints

| Operation | Method | Endpoint | Description |
|-----------|--------|----------|-------------|
| List Pending | GET | `/api/Notification/pending` | Get all pending notifications (Officer) |
| Get Notification | GET | `/api/Notification/{id}` | Retrieve a specific notification |
| Approve Notification | PUT | `/api/Notification/{id}/approve` | Approve notification with dock assignment |
| Reject Notification | PUT | `/api/Notification/{id}/reject` | Reject notification with reason |
