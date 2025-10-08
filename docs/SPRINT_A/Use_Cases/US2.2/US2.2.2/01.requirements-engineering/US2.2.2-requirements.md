# US2.2.2 – Register/Update Vessel Records

## 1. Requirements Engineering

### 1.1. User Story Description

As a **Port Authority Officer**, I want to **register and update vessel records**, so that valid vessels can be referenced in visit notifications.

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**

- Each vessel record must include key attributes such as IMO number, vessel name, vessel type, and operator/owner.
- The system must validate that the IMO number follows the official format (seven digits with a check digit), otherwise reject it.
- Vessel records must be searchable by IMO number, name, or operator.

**From the client clarifications:**

> **Question:** How should the system validate the IMO number format?  
> **Answer:** The IMO number must strictly follow the official format: seven digits, where the last digit is a check digit calculated according to IMO rules.

> **Question:** Can two vessels have the same IMO number?  
> **Answer:** No, the IMO number must be globally unique.

> **Question:** Can the vessel type of a record be changed during an update?  
> **Answer:** Yes, but only to an existing vessel type already defined in the system.

### 1.3. Acceptance Criteria

- **AC1:** Each vessel record must include IMO number, vessel name, vessel type, and operator/owner.
- **AC2:** The system must validate that the IMO number follows the official format (7 digits with check digit).
- **AC3:** Vessel records must be searchable by IMO number, name, or operator.
- **AC4:** Vessel type in the record must correspond to an existing vessel type.

### 1.4. Found out Dependencies

- Depends on US2.2.1 – Create/Update Vessel Types (since vessel type must exist before assigning it to a vessel).

### 1.5 Input and Output Data

**Input Data:**

- Typed data:
    - IMO number (7 digits + check digit)
    - Vessel name
    - Vessel type (must exist in system)
    - Operator/Owner

**Output Data:**

- (In)Success of the operation (confirmation or error message).

### 1.6. System Sequence Diagram (SSD)

![US2.2.2-SSD](svg/US2.2.2-SSD.svg)