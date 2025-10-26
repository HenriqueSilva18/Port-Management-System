# US2.2.8 – Create/Submit Vessel Visit Notification

## 1. Requirements Engineering

### 1.1. User Story Description
As a **Shipping Agent Representative**, I want to **create/submit a Vessel Visit Notification (VVN)**, so that vessel berthing and subsequent (un)loading operations at the port are **scheduled and planned** in space and timely manner.

---

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**
- The **Cargo Manifest** data for unloading and/or loading is included in the VVN.
- The system must validate that referenced **container identifiers comply with ISO 6346:2022**.
- **Crew information** (name, citizen id, nationality) might be requested, when necessary, for compliance with security protocols.

**Clarifications (engineering assumptions reflected in code):**
- VVN lifecycle states: `IN_PROGRESS` → `SUBMITTED` → (`APPROVED` with assigned dock **or** `REJECTED` with reason). The agent may `WITHDRAW` before a decision.
- When **CargoType = HAZMAT**, at least **one Safety Officer** must be provided in crew information.
- **Identifier formats** are system-generated: VVN id `VNF0000001...`, Safety Officer id may reuse the **CitizenId** VO (or use own prefix if configured).
- **Dates**: `ExpectedArrival` **must precede** `ExpectedDeparture`.

---

### 1.3. Acceptance Criteria

- **AC1** – The **Cargo Manifest** data for unloading/loading is included in the notification (volume, type, special requirements).
- **AC2** – The system validates **ISO 6346:2022** for all container identifiers referenced by the manifest.
- **AC3** – **Crew data** (captain name, number of crew, safety officers) can be requested and must be persisted; for **HAZMAT**, at least one **Safety Officer** is mandatory.
- **AC4** – The VVN can be saved as **IN_PROGRESS** and edited later; when ready, it can be **SUBMITTED**.
- **AC5** – Upon authority decision, the VVN becomes **APPROVED** (with **AssignedDock**) or **REJECTED** (with **RejectionReason**). The decision is recorded in a **Decision Log**.
- **AC6** – The agent can **WITHDRAW** a VVN before an authority decision.
- **AC7** – API returns appropriate **HTTP statuses** and clear **error messages** for validation failures.

---

### 1.4. Found Out Dependencies
- **Cargo Manifest** domain (CargoType, containers list and identifiers).
- **Shared VOs**: `Identifier`, `CitizenId`, `IMO`.
- **Unit of Work** and **Identifier generation** utilities.
- **Ports/Docks master data** (for validation when assigning docks).

---

### 1.5. Input and Output Data

**Input Data (typed):**
- `vesselIMO : string`
- `expectedArrival : DateTime`
- `expectedDeparture : DateTime`
- `cargoType : enum (e.g., GENERAL, REEFER, HAZMAT, …)`
- `cargoVolume : int`
- `specialRequirements : string?`
- `representativeId : string (CitizenId)`
- `organizationId : string (Identifier)`
- `crewInformation : { captainName : string, numCrewMembers : int, safetyOfficers? : [{ id : string, name : string, nationality : string }] }`

**Output Data:**
- Success/Failure of the operation.
- On success: a `NotificationDTO` with:
    - `id`, `status` (`IN_PROGRESS` on create; updated on submit/approve/reject/withdraw)
    - `expectedArrival/Departure`, `cargoType`, `cargoVolume`, `specialRequirements`
    - `vesselIMO`, `representativeId`, `organizationId`
    - `crewInformation`, optional `assignedDock` or `rejectionReason`
    - `decisionLog` entries (timestamp, officerId, outcome, reason/dock)
- On failure: **error messages** describing violated rules (dates order, HAZMAT rule, ISO 6346 validation, etc.).
