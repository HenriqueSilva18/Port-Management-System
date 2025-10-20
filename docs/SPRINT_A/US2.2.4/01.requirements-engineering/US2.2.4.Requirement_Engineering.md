# US2.2.4 – Register/Update Storage Areas

## 1. Requirements Engineering

### 1.1. User Story Description

As a **Port Authority Officer**, I want to **register and update storage areas**, so that (un)loading and storage operations can be assigned to the correct locations.

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**

* The port includes **yards** and **warehouses**, both serving as storage facilities managed by the Port Authority.
    
* Each **storage area** must include key attributes such as its **unique identifier**, **type** (e.g., yard or warehouse), **location** within the port, and **maximum capacity (in TEUs)**.

* The system must ensure that the **current occupancy never exceeds the maximum capacity**.

* Some storage areas (particularly **yards**) may be **restricted to specific docks**, usually the closest ones, while others may serve the **entire port**.

* **Distances** between docks and storage areas must be **manually recorded** to support future **logistics planning** and **optimization**.
**From the client clarifications:**

> **Question:** When registering a storage area, must the Port Authority Officer insert the distance to every dock? For example, if there are 5 docks, must 5 distances be entered?   
> **Answer:** Yes, if the storage area serves all docks, the distances to each dock must be recorded manually.

> **Question:** Is it necessary to keep the distance between different storage areas?  
> **Answer:** No, at this stage it is not required to store distances between storage areas.

> **Question:** Should yards and warehouses be grouped as one “Storage Area” type, or treated separately since they serve different purposes?  
> **Answer:** They can be grouped under “Storage Area,” as both represent facilities managed by the Port Authority. However, the system should allow the user to specify the type (yard or warehouse) when creating or updating, since their functions may differ in other contexts.

### 1.3. Acceptance Criteria

* **AC1:** Each storage area must have a **unique identifier**, **type** (e.g., yard, warehouse), and **location** within the port.
* **AC2:** Each storage area must include **maximum capacity (TEUs)** and **current occupancy**.
* **AC3:** A storage area may **serve all docks** by default, or be restricted to **specific docks**.
* **AC4:** **Distance information** between docks and storage areas must be **recorded** to support future logistics planning and optimization.
* **AC5:** **Updates** must not allow the current occupancy to **exceed** the **maximum capacity**.

### 1.4. Found Out Dependencies

* **US2.2.3 – Register/Update Docks:** Required to define the docks that a storage area can serve.

### 1.5. Input and Output Data

**Input Data:**

* Typed data:
  * Unique identifier
  * Type (yard / warehouse / etc)
  * Location
  * Maximum capacity (in TEUs)
  * Current occupancy (in TEUs)
  * Served docks (optional)
  * Distance to each dock (in meters)

**Output Data:**

* Confirmation of (in)success of the operation

### 1.6. System Sequence Diagrams (SSD)

**Create (Register) Storage Area**

![US2.2.4-Register](svg/US2.2.4-Register.svg)

**Update Storage Area**

![US2.2.4-Update](svg/US2.2.4-Update.svg)