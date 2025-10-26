# US2.2.10 – Search/View Vessel Visit Notifications

## 1. Requirements Engineering

### 1.1. User Story Description

As a **Shipping Agent Representative**, I want to **search and view Vessel Visit Notifications (VVN)** — including their **current status, dock assignment (if any), and rejection reason (if any)** — so that I can track the approval process and plan operations accordingly.

---

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**

- Each VVN has a **status**: `IN_PROGRESS`, `SUBMITTED`, `APPROVED`, `REJECTED`, `WITHDRAWN`.
- The system must provide a way to **list and filter** VVNs and to **view detailed information** for a selected VVN.
- Results should be **sorted by most recent update** by default.

**From the client clarifications:**

> **Question:** Who can see a VVN?  
> **Answer:** The **Shipping Agent Representative** can see VVNs created by **their organization**. The **Port Authority Officer** can see all VVNs.

> **Question:** Which filters are required?  
> **Answer:** At least by **vessel IMO**, **status**, **representative**, and **time period** (e.g., expected arrival window).

> **Question:** What should be shown in the list?  
> **Answer:** **ID**, **vessel IMO**, **status**, **representative**, **organization**, **expected arrival/departure**, **dock assignment (if any)**, **rejection reason (if any)**, and **last updated**.

> **Question:** What happens when no notifications match the filters?  
> **Answer:** Return an **empty list** (`200 OK`), not an error.

> **Question:** Are pagination and sorting required?  
> **Answer:** Sorting by **last updated desc** is required by default; **pagination is optional** but recommended if dataset is large.

---

### 1.3. Acceptance Criteria

- **AC1:** The system must list all VVNs **visible to the requester** (org-scoped for agents; global for officers).
- **AC2:** The list must include: **ID, vessel IMO, status, representative, organization, expected arrival/departure, dock assignment (if any), rejection reason (if any), last updated**.
- **AC3:** The search endpoint must support **filters** (any combination): `vesselIMO`, `status`, `representativeId`, `fromDate`, `toDate`.
- **AC4:** Results must be **sorted by last updated (desc)** by default.
- **AC5:** If no records match, return **`200 OK` with an empty array**.
- **AC6:** Access control: **agents** may only see **their organization’s** VVNs; **officers** may see all.
- **AC7:** The API must return appropriate statuses:
    - `200 OK` – successful list/detail retrieval,
    - `400 Bad Request` – invalid filter values or date range,
    - `403 Forbidden` – access to VVNs outside the agent’s organization,
    - `404 Not Found` – detail request for non-existing VVN,
    - `500 Internal Server Error` – unexpected failures.

---

### 1.4. Found out Dependencies

- **Existing domain & persistence (from US2.2.8/2.2.9):** `Notification`, `NotificationStatus`, crew/decision log structures.
- **Repositories & services:** `INotificationRepository` (search by criteria), `NotificationService` (mapping & access rules).
- **DTOs:** `NotificationDTO` / `NotificationSummaryDTO`.
- **Infrastructure:** Authentication/authorization (to infer **requester’s role** and **organization**), optional pagination utilities.

---

### 1.5. Input and Output Data

**Input Data (typed):**

- `vesselIMO : string?`
- `status : string?` (one of `IN_PROGRESS|SUBMITTED|APPROVED|REJECTED|WITHDRAWN`)
- `representativeId : string?`
- `fromDate : DateTime?`
- `toDate : DateTime?`

*(All are optional; if none are provided, return all VVNs visible to the requester.)*

**Output Data:**

- **On success (list):** `200 OK` with `NotificationSummaryDTO[]`, each containing:
    - `id : string`
    - `vesselIMO : string`
    - `status : string`
    - `representative : string`
    - `organization : string`
    - `expectedArrival : DateTime`
    - `expectedDeparture : DateTime`
    - `dockAssignment? : string`
    - `rejectionReason? : string`
    - `lastUpdated : DateTime`

- **On success (details):** `200 OK` with full `NotificationDTO` (includes cargo, crew, decision log, etc.).

- **On failure:** error message(s), e.g.:
    - `"Invalid status filter provided."`
    - `"Access denied: organization mismatch."`
    - `"fromDate must be earlier than toDate."`
    - `"Notification with id 'NOT0001234' not found."`
