# US2.2.12 – Register and Manage Physical Resources

## 1. Requirements Engineering

### 1.1. User Story Description
As a **Logistics Operator**, I want to **register and manage physical resources (create, update, deactivate)**, so that they can be accurately considered during planning and scheduling operations.

---

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**
- Resources include **cranes (fixed and mobile)**, **trucks**, and other **equipment** directly involved in vessel and yard operations.
- Each resource must have a **unique alphanumeric code** and a **description**.
- Each resource must store its **operational capacity**, which varies according to the kind of resource, and, if any, the **assigned area** (e.g., Dock A, Yard B).
- Additional properties must include:
    - **Current availability status** (active, inactive, under maintenance);
    - **Setup time** (in minutes), if relevant, before starting operations;
    - **(Staff) Qualification requirements**, ensuring only properly certified staff can be scheduled with the resource.
- **Deactivation/reactivation** must not delete resource data but preserve it for audit and historical purposes.
- Resources must be **searchable and filterable** by code, description, kind of resource, and status.

**From the client clarifications:**

**Q:** “Each resource must store its operational capacity, which varies according to the kind of resource, and, if any, the assigned area.” When we are talking about the relation between storage area and physical resource, is it something related to scheduling of operations or does this mean that, when registering a physical resource, it needs to have a storage area associated?  
**A:** We are not dealing with scheduling or planning functionalities in this sprint. We only need to assign areas (docks, storage areas) to resources that are fixed. For instance, an STS crane might be assigned to Dock A, while another might be assigned to Dock B. Yard gantry cranes are mobile and therefore not assigned to any area.

**Q:** Are there any constraints regarding the number of characters for the alphanumeric code and description?  
**A:** Code: maximum 20 characters; Description: maximum 255 characters.

**Q:** In what unit is the setup time expressed?  
**A:** All time durations in the system must be recorded internally in **seconds**. For input/output purposes, time values should be displayed in a human-readable format.

**Q:** Even for ETA and ETD? Or can those be expressed in HH:MM format?  
**A:** The rule above applies only to **time durations** (e.g., 1h34m). It does not apply to specific **date/time moments** (e.g., ETA/ETD).

**Q:** When a resource is deactivated, should it be possible to reactivate it later?  
**A:** Yes, resources may be deactivated and reactivated multiple times, for instance, for maintenance.

**Q:** Should the user be required to provide a reason for deactivation?  
**A:** Yes, a reason for deactivation should be requested.

**Q:** When updating a physical resource, should the user be able to change its status (e.g., from active to maintenance, or to inactive)?  
**A:** Status changes can be handled together with or separately from other updates. (De)activation can occur independently.

**Q:** What fields can be updated by the logistics operator?  
**A:** All fields except the **code**, which must remain unique.

**Q:** How should operational capacity be defined for physical resources? Are there other types beyond cranes and trucks?  
**A:** It is sufficient to consider **cranes** and **trucks** only.
- Cranes: capacity measured in **average containers per hour**.
- Trucks: capacity measured in **containers per trip** and **average speed per hour**.

**Q:** When creating a physical resource, should its status be automatically assigned to “available” or chosen by the operator?  
**A:** By default, it should be set to **available**.

**Q:** Is it possible for one staff member to operate more than one resource during overlapping operational windows?  
**A:** In US2.2.11 and US2.2.12, we are **not assigning staff to resources**. We are only recording information about each staff member and each physical resource. In later user stories, the system will handle assignments based on qualifications and availability. Staff can operate multiple resources as long as they have the required qualifications.

---

### 1.3. Acceptance Criteria
- **AC1:** Each physical resource has a **unique alphanumeric code** (≤ 20 characters).
- **AC2:** Each resource has a **description** (≤ 255 characters).
- **AC3:** Each resource includes an **operational capacity**, depending on the type:
    - Crane → average containers/hour;
    - Truck → containers/trip and average speed/hour.
- **AC4:** A resource may be **assigned to an area** (Dock, Yard, etc.) if it is a **fixed** resource; mobile resources have no assigned area.
- **AC5:** Each resource includes:
    - **Status:** active, inactive, or under maintenance;
    - **Setup time:** stored internally in seconds, shown in a readable format;
    - **Qualification requirements**, if applicable.
- **AC6:** When a resource is **deactivated**, the system must:
    - Store the **reason** for deactivation;
    - Preserve historical data for auditing purposes;
    - Allow **reactivation** later.
- **AC7:** On **update**, all fields except the unique code are editable.
- **AC8:** Newly created resources default to **available** status unless otherwise specified.
- **AC9:** Resources are **searchable and filterable** by **code**, **description**, **type**, and **status**.

---

### 1.4. Found Out Dependencies
- **US2.2.11 – Register and Manage Staff Members:** Staff may later be linked to resources during scheduling operations.
- **US2.2.13 – Register and Manage Qualifications:** Resources may require qualifications to be operated.

---

### 1.5. Input and Output Data

**Input Data (typed):**
- `code` (string, alphanumeric, ≤ 20; **unique**)
- `description` (string, ≤ 255)
- `type` (enum: CRANE | TRUCK)
- `operationalCapacity` (depends on type)
- `assignedArea` (string or null)
- `status` (enum: ACTIVE | INACTIVE | MAINTENANCE)
- `setupTime` (integer, seconds)
- `requiredQualifications` (list of qualification codes)
- `deactivationReason` (string, optional, only when deactivating)

**Output Data:**
- Confirmation of operation success/failure.
- On queries: list of resources (supporting **filter by code, description, type, or status**).

---

### 1.6. System Sequence Diagrams (SSD)
**Create (Register) Physical Resource**  
![US2.2.12-Register](svg/US2.2.12-Register.svg)

**Update Physical Resource**  
![US2.2.12-Update](svg/US2.2.12-Update.svg)

**Deactivate / Reactivate Physical Resource**  
![US2.2.12-Deactivate](svg/US2.2.12-Deactivate.svg)