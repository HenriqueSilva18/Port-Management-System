# US2.2.3. - Register/Update Docks

## 1. Requirements Engineering

### 1.1. User Story Description

> As a **Port Authority Officer**, I want to **register and update docks**, so that the system accurately reflects the docking capacity of the port.

### 1.2. Customer Specifications and Clarifications 

**From the specifications document:**

* n/a

**From the client clarifications:**

> **Question:** Regarding this user story, can you confirm if a dock supports only one vessel type?
> >**Answer:** No! That is clearly wrong. An acceptance criteria states that "The officer must specify the vessel types allowed to berth there.". On a given dock may berth several vessel types (e.g. Feeder and Panamax).

> **Question:** Regarding the user story for registering and updating a dock, we are not sure what is meant by "location within the port." Should this be stored as geographic coordinates, or as a relative/semantic position (e.g., area, zone) within the port?
> >**Answer:** In this case, you may consider the "location within the port" as a free text.

### 1.3. Acceptance Criteria

* **AC1:** A dock record must include a unique identifier, name/number, location within the port, and physical characteristics (e.g., length, depth, max draft).
* **AC2:** The officer must specify the vessel types allowed to berth there.
* **AC3:** Docks must be searchable and filterable by name, vessel type, and location.

### 1.4. Found out Dependencies

* There is a dependency on "US2.2.1 - Register/Update Vessel Type" as there must exist vessel types before assigning allowed types to docks.

### 1.5 Input and Output Data

**Input Data:**

* Typed data:
    * a name
    * the lenght
    * the depth
    * the max draft
    * a location

* Selected data:
    * the allowed vessel types

**Output Data:**

* List of vessel types
* (In)Success of the operation

### 1.6. System Sequence Diagram (SSD)

![US2.2.3-SSD](svg/US2.2.3-SSD.svg)

### 1.7 Other Relevant Remarks

**(i) special requirements:**
- n/a

**(ii) data and/or technology variations:**
- n/a

**(iii) how often this US is held:**
- n/a