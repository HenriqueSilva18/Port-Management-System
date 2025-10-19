# US2.2.5 – Register Shipping Agent Organization

## 1. Requirements Engineering

### 1.1. User Story Description

> As a **Port Authority Officer**, I want to **register new shipping agent organizations**, so that they can operate within the port’s digital system.

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**

* Each organization must have at least an identifier, legal and alternative names, an address, and its tax number.
* Each organization must include at least one representative at the time of registration.

**From the client clarifications:**

> **Question:** Must an organization always have at least one representative when it is registered?
> **Answer:** Yes. The registration of a shipping agent organization is only valid if at least one representative is defined.

> **Question:** Are multiple representatives allowed at registration time?
> **Answer:** Yes, the organization can have more than one representative; the minimum required is one.

> **Question:** Is the tax number unique for each organization?
> **Answer:** Yes, the system must enforce uniqueness for the tax number field.

### 1.3. Acceptance Criteria

* **AC1:** Each organization must include identifier, legal and alternative names, address, and tax number.
* **AC2:** Each organization must include at least one representative during registration.
* **AC3:** Representatives must contain name, citizen ID, nationality, email, and phone number.
* **AC4:** Email and phone number are used for system notifications and authentication.
* **AC5:** The system must validate the uniqueness of the organization’s tax number.

### 1.4. Found Out Dependencies

* **Depends on US2.2.6 – Manage Shipping Agent Representatives**, as at least one representative must exist when an organization is registered.

### 1.5. Input and Output Data

**Input Data:**

* Typed data:
  * Legal Name
  * Alternative Name
  * Address
  * Tax Number

* Nested data (representatives):
  * Name
  * Citizen ID
  * Nationality
  * Email
  * Phone number

**Output Data:**

* Confirmation message (success or error)
* Organization summary including representatives

### 1.6. System Sequence Diagram (SSD)

![US2.2.5-SSD](svg/US2.2.5-SSD.svg)

### 1.7. Other Relevant Remarks

**(i) special requirements:**
- At least one representative is mandatory.

**(ii) data and/or technology variations:**
- Email must be valid and unique.

**(iii) how often this US is held:**
- When new shipping agent organizations are registered or updated.
