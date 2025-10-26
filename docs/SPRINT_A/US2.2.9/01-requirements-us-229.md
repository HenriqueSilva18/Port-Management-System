# US2.2.9 – Manage Vessel Visit Notifications

## 1. Requirements Engineering

### 1.1. User Story Description

As a **Shipping Agent Representative**, I want to **create, update, submit, and withdraw vessel visit notifications**, so that the port authority can plan vessel arrivals and allocate resources efficiently.

---

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**

- A vessel visit notification includes **identification details**, **cargo information**, **crew data**, and **expected time windows** for arrival and departure.
- Each notification progresses through defined **statuses**:  
  `IN_PROGRESS → SUBMITTED → (APPROVED | REJECTED | WITHDRAWN)`.
- Only notifications in status **IN_PROGRESS** can be **updated, submitted, or withdrawn**.
- Once a notification is **SUBMITTED**, it can no longer be edited by the representative.

---

**From the client clarifications:**

> **Question:** Who is responsible for creating a vessel visit notification?  
> **Answer:** The **Shipping Agent Representative** creates and edits it while it remains *In Progress*.

> **Question:** What does “submission” mean in this context?  
> **Answer:** Submission marks the notification as *finalized* and ready for port authority review. The status changes from **IN_PROGRESS** to **SUBMITTED**.

> **Question:** Can the representative cancel a notification?  
> **Answer:** Yes, but only if it is still **IN_PROGRESS** or **SUBMITTED**. When withdrawn, the status changes to **WITHDRAWN**.

> **Question:** Who can approve or reject a submitted notification?  
> **Answer:** Only the **Port Authority Officer**, after reviewing all information (this behavior is part of another user story).

> **Question:** Can a vessel visit notification be updated after approval or rejection?  
> **Answer:** No. Once **APPROVED** or **REJECTED**, it becomes read-only and can only be viewed.

> **Question:** How are identifiers assigned?  
> **Answer:** IDs are **auto-generated** by the system with the prefix `NOT` and a sequential number (e.g., `NOT0000001`).

> **Question:** How is crew information structured?  
> **Answer:** It includes **captain name**, **number of crew members**, and a list of **safety officers** (each with ID, name, nationality).

> **Question:** What happens if a required field is missing during creation?  
> **Answer:** The system rejects the operation with a clear message indicating which field is missing or invalid.

---

### 1.3. Acceptance Criteria

- **AC1:** A vessel visit notification must include:
    - Representative ID, Organization ID, Vessel IMO, Cargo Type, Cargo Volume, Special Requirements, Expected Arrival, Expected Departure, and Crew Information.
- **AC2:** Each notification is assigned a unique auto-generated ID with prefix `NOT`.
- **AC3:** Initial status is always **IN_PROGRESS**.
- **AC4:** A notification can only be **updated** while **IN_PROGRESS**.
- **AC5:** A notification can only be **submitted** while **IN_PROGRESS**.
- **AC6:** Upon submission, the status changes to **SUBMITTED** and the notification becomes read-only for the representative.
- **AC7:** A notification can be **withdrawn** while **IN_PROGRESS** or **SUBMITTED**, changing its status to **WITHDRAWN**.
- **AC8:** Each notification maintains a **decision log** containing all approval/rejection/withdrawal decisions with timestamps.
- **AC9:** The system validates that all required fields are filled and consistent (e.g., arrival date before departure, non-negative cargo volume).
- **AC10:** The API must return appropriate **HTTP statuses**:
    - `201 Created` (creation success),
    - `200 OK` (update/submission success),
    - `400 Bad Request` (invalid data or wrong state transition),
    - `404 Not Found` (nonexistent notification),
    - `409 Conflict` (status not allowing requested action).

---

### 1.4. Found out Dependencies

- **Domain Classes:** `Notification`, `CrewInformation`, `SafetyOfficer`, `DecisionLogEntry`.
- **Repositories:** `INotificationRepository`, `ISafetyOfficerRepository`.
- **Factories:** `INotificationFactory` for domain object creation.
- **Persistence Mappers:** `NotificationMapper`, `SafetyOfficerMapper`, `DecisionLogEntryMapper`.
- **Infrastructure Components:**
    - Identifier generator (`IdentifierUtils.GenerateNextId`)
    - Unit of Work pattern for transactional integrity.
- **External Data Dependencies:** Vessel registry (for IMO validation) and Organization master data (for representative linkage).

---

### 1.5. Input and Output Data

#### **Input Data (typed):**

**For Creation (`POST /api/Notification`):**
- `representativeId : string`
- `organizationId : string`
- `vesselIMO : string`
- `cargoVolume : int` (≥ 0)
- `specialRequirements : string`
- `expectedArrival : DateTime`
- `expectedDeparture : DateTime`
- `cargoType : string`
- `crewInformation : { captainName : string, numCrewMembers : int, safetyOfficers : [ { id, name, nationality } ] }`

**For Update (`PUT /api/Notification/{id}`):**
- Same fields as creation, except IDs are immutable.
- Only allowed if notification status = `IN_PROGRESS`.

**For Submission (`PUT /api/Notification/{id}/submit`):**
- No body required.
- Only allowed if status = `IN_PROGRESS`.

**For Withdrawal (`PUT /api/Notification/{id}/withdraw`):**
- Optional `reason : string`.
- Only allowed if status = `IN_PROGRESS` or `SUBMITTED`.

---

#### **Output Data:**

**On success:**  
A **NotificationDTO** including:
- `id`, `representativeId`, `organizationId`, `vesselIMO`,  
  `cargoVolume`, `specialRequirements`,  
  `expectedArrival`, `expectedDeparture`, `cargoType`,  
  `crewInformation`,  
  `status`, `assignedDock?`, `rejectionReason?`,  
  and `decisionLog` (with timestamps, officer IDs, and outcomes).

**On failure:**
- Clear **error message(s)** describing the violated business rule.  
  Examples:
    - `"Expected departure cannot be earlier than expected arrival."`
    - `"Cannot submit a notification already in SUBMITTED state."`
    - `"Safety officer nationality is missing."`
    - `"Invalid cargo type."`

---

 **Summary:**  
This user story defines the **complete lifecycle** of a vessel visit notification from creation to submission and withdrawal, enforcing domain consistency, controlled state transitions, and reliable persistence through the layered architecture.
