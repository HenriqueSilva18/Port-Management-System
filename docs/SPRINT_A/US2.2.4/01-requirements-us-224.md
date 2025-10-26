# US2.2.4 – Create/Update Storage Areas

## 1. Requirements Engineering

### 1.1. User Story Description

As a **Port Authority Officer**, I want to **create and update storage areas**, so that the port can correctly manage capacity, occupancy, and dock service/dispatch planning.

---

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**

- A storage area records **name**, **location**, **type**, and **maximum capacity** (in TEUs).
- The system should track **current occupancy** (TEUs) and support planning information about **served docks** and their **distances**.

**From the client clarifications:**

> **Question:** Can the officer choose which docks a storage area serves, or does it serve all docks by default?  
> **Answer:** By default, if no list is provided, the storage area **serves all docks**. If a list is provided, the area serves **only** those docks.

> **Question:** Can we register distances to docks if the storage area serves all docks by default?  
> **Answer:** **No.** Distances can only be defined **for docks explicitly listed** as served.

> **Question:** Can `current occupancy` be set during creation?  
> **Answer:** Yes, but it must satisfy **`0 ≤ current ≤ maximum capacity`**. Otherwise, the creation/update is rejected.

> **Question:** What data type is used for distances and what units should we adopt?  
> **Answer:** Distances are **decimal numbers** (e.g., meters). The unit is defined by the port’s standard and must be used consistently.

> **Question:** Are storage area identifiers manually provided?  
> **Answer:** No. The system generates an ID with prefix **`STO`** and a sequential number (e.g., `STO0000001`).

> **Question:** How is the storage area **type** provided?  
> **Answer:** As a **string** that maps (case-insensitive) to the domain enum `StorageAreaType` (e.g., `Yard`, `Reefer`, `DangerousGoods`, …). Invalid types are rejected.

---

### 1.3. Acceptance Criteria

- **AC1:** A storage area must include **name**, **location**, **type**, and **maximum capacity (TEUs)**.
- **AC2:** The **current occupancy (TEUs)** must always satisfy `0 ≤ occupancy ≤ maximum capacity`.
- **AC3:** If **no served docks** are specified, the storage area **serves all docks** by default.
- **AC4:** If **dock distances** are provided, each dock must be **present in the served docks list**; otherwise, the operation is rejected.
- **AC5:** The system must support updating **name, location, type, maximum capacity, current occupancy, served docks, and dock distances**.
- **AC6:** The system must provide **computed fields** in responses: **available capacity** and **occupancy percentage**.
- **AC7:** Storage area IDs are **auto-generated** with the format `STO` + 7 digits (e.g., `STO0000001`).
- **AC8:** The API must return **appropriate HTTP statuses** (e.g., `201 Created`, `200 OK`, `400 Bad Request`, `404 Not Found`, `204 No Content`) and clear error messages on validation failures.

---

### 1.4. Found out Dependencies

- **Docks master data** (for semantic correctness of served dock identifiers).
- **Identifier generation utility** (`IdentifierUtils.GenerateNextId`) and **Unit of Work** for transactional consistency.
- **Domain types**: `StorageAreaType` (enum), `Identifier`, `Location`.
- **Persistence mapping**: `StorageAreaMapper` ↔ `StorageAreaDataModel` (JSON serialization of `ServedDockIds`/`DockDistances`).

---

### 1.5. Input and Output Data

**Input Data (typed):**

- `name : string`
- `location : string`
- `type : string` (case-insensitive, maps to `StorageAreaType`)
- `maximumCapacityTEUs : int` (≥ 0)
- `currentOccupancyTEUs : int` (≥ 0, ≤ maximum)
- `servedDockIds : List<string>?` (optional; empty/null ⇒ serves all docks)
- `dockDistances : Dictionary<string,double>?` (optional; only for listed docks)

**Output Data:**

- Success/Failure of the operation.
- On success, a **StorageAreaDTO** including:
    - `id`, `name`, `location`, `type`, `maximumCapacityTEUs`, `currentOccupancyTEUs`,
    - `availableCapacityTEUs`, `occupancyPercentage`,
    - `servedDockIds`, `dockDistances`.
- On failure, **error message(s)** describing the violated rule (e.g., invalid type, occupancy exceeds capacity, distances for non-served docks).
