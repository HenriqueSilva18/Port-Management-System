# US2.2.11. - Register/Manage Staff Members

## 1. Requirements Engineering

### 1.1. User Story Description

As a **Port Authority Officer**, I want to **register, update, and list staff members**, so that I can properly manage the human resources available at the port, including their contact details and assigned qualifications.

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**

* Staff members must be uniquely identified by a mecanographic number.
* Staff member information must include name, email, phone number, and current employment status (e.g., active, on leave).
* Staff members are associated with a set of qualifications (many-to-many relationship).

**From the client clarifications:**

> **Question:** Can a staff member's mecanographic number change after registration?
> >**Answer:** No. The mecanographic number is the unique and immutable identifier for a staff member. It cannot be changed once assigned.

> **Question:** What happens if I try to register a staff member with an email or phone number that already exists for another staff member?
> >**Answer:** The system should allow duplicate emails or phone numbers, as long as the mecanographic number is unique. The system should only validate the format of the email and phone number, not their uniqueness.

> **Question:** What happens if a staff member's status changes (e.g., from 'active' to 'on leave')?
> >**Answer:** The system must allow the update of the current status, along with other mutable details like name, email, and phone number.

### 1.3. Acceptance Criteria

* **AC1:** The system must ensure that the **mecanographic number** is unique across all staff members.
* **AC2:** Staff members must be searchable and filterable by **mecanographic number, name, and current status**.
* **AC3:** It must be possible to **add** and **remove** qualifications from an existing staff member.
* **AC4:** The system must return an error if an attempt is made to update the **mecanographic number** of a staff member.

### 1.4. Found out Dependencies

* **Qualification (US2.2.10):** The `StaffMember` entity depends on the `Qualification` entity, as staff members can be associated with a set of existing qualifications.

### 1.5 Input and Output Data

**Input Data (Create/Update):**

* Typed data:
    * a mecanographic number (immutable after creation)
    * a name
    * an email
    * a phone number
    * a current status (must match a valid status enum, e.g., 'Active', 'OnLeave')
    * a list of qualification codes (optional, for creation)

**Output Data:**

* (In)Success of the operation
* The created or updated Staff Member details (DTO).
