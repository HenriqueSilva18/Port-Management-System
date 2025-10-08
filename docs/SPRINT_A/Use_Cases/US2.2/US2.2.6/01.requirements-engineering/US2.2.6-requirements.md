# US2.2.6 – Manage Shipping Agent Representatives

## 1. Requirements Engineering

### 1.1. User Story Description

> As a **Port Authority Officer**, I want to **register and manage representatives of a shipping agent organization (create, update, deactivate)**, so that the right individuals are authorized to interact with the system on behalf of their organization.

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**

* Each representative must be associated with **exactly one shipping agent organization**.
* Required representative details include:
  * Name
  * Citizen ID
  * Nationality
  * Email
  * Phone number
* Representatives can be **created, updated, and deactivated**, but not deleted from the system.

**From the client clarifications:**

> **Question:** Can a representative be linked to more than one organization?
> **Answer:** No. A representative is always linked to a single organization.

> **Question:** Can a representative be deleted permanently?
> **Answer:** No. Representatives can only be deactivated (soft delete) — their data must remain stored for auditing and historical purposes.

> **Question:** Can representatives share the same email?
> **Answer:** No. Each email must be unique, as it will be used for authentication and system notifications.

> **Question:** When a representative is updated, can their email or organization be changed?
> **Answer:** Changing the organization is not allowed; changing the email requires uniqueness validation.

### 1.3. Acceptance Criteria

* **AC1:** Each representative must belong to exactly one shipping agent organization.
* **AC2:** The system must allow **creation**, **update**, and **deactivation** of representatives.
* **AC3:** Each representative must include name, citizen ID, nationality, email, and phone number.
* **AC4:** The representative’s **email must be unique** across the system.
* **AC5:** Deactivation is implemented as a **soft delete** (`Active=false`).
* **AC6:** Representatives cannot be created if their associated organization does not exist.

### 1.4. Found Out Dependencies

* **Depends on US2.2.5 – Register Shipping Agent Organization**, since each representative must be associated with a valid organization that was previously registered.

### 1.5. Input and Output Data

**Input Data:**

* **Typed data:**
  * Name
  * Citizen ID
  * Nationality
  * Email
  * Phone number

* **Selected data:**
  * Associated Organization (chosen from existing ones)

**Output Data:**

* Confirmation message (success or error).
* Updated representative information, including organization association.

### 1.6. System Sequence Diagram (SSD)

![US2.2.6-SSD](svg/US2.2.6-SSD.svg)

### 1.7. Other Relevant Remarks

**(i) special requirements:**
- The representative’s email must be valid and unique across the entire system.
- Deactivation should not remove the representative’s record from the database.

**(ii) data and/or technology variations:**
- The association between representatives and organizations must enforce referential integrity at database level.
- The user interface should filter organizations dynamically when selecting one for a new representative.

**(iii) how often this US is held:**
- Whenever representatives need to be created, updated, or deactivated by the Port Authority Officer.
