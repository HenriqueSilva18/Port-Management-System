# US2.2.1. - Create/Update vessel types

## 1. Requirements Engineering

### 1.1. User Story Description

As a **Port Authority Officer**, I want to **create and update vessel types**, so that vessels can be classified consistently and their operational constraints are properly defined.

### 1.2. Customer Specifications and Clarifications 

**From the specifications document:**

* Vessel types must include attributes such as name, description, capacity, and operational
constraints.

**From the client clarifications:**

> **Question:** The vessel type defines the dimensions, capacity and cargo disposition of all vessels of that type or is some variation possible within the same type?
And which are the max dimensions and cargo disposition for each type?
> >**Answer:** 1. For simplicity, you should consider that no variation is possible. 2. Such dimensions are defined by the user, i.e., the Port Authority Officer.
Some examples of vessel types are mentioned of the system description document.
Moreover, it states that "The type of vessel determines the maximum number of rows, bays, and tiers, and therefore its maximum TEU capacity.".

> **Question:** What's the difference between "cargo capacity" and "container volume"? We believe they should represent distinct attributes, but we're not sure.
> >**Answer:** Both expressions refer to the maximum number of containers (e.g.: 18000) in the adopted unit of measurement (TEU).

> **Question:** Can there be more than one vessel type with the same name?
> >**Answer:** No! Names are unique.

### 1.3. Acceptance Criteria

* **AC1:** Vessel types must include attributes such as name, description, capacity, and operational
constraints (e.g.: maximum number of rows, bays, and tiers).
* **AC2:** Vessel types must be available for reference when registering vessel records.
* **AC3:** Vessel types must be searchable and filterable by name and description.

### 1.4. Found out Dependencies

* n/a

### 1.5 Input and Output Data

**Input Data:**

* Typed data:
    * a name
    * a description
    * the capacity
    * the max rows
    * the max bays
    * the max tiers

**Output Data:**

* (In)Success of the operation

### 1.6. System Sequence Diagram (SSD)

![US2.2.1-SSD](svg/US2.2.1-SSD.svg)