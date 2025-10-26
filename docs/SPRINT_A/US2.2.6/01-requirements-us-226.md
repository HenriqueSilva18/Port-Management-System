# US2.2.6 - Register and Manage Representatives

## 1. Requirements Engineering

### 1.1. User Story Description

As a **Port Authority Officer**, I want to **register and manage representatives of a shipping agent organization** (create, update, deactivate), so that the right individuals are authorized to interact with the system on behalf of their organization.

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**

* Each representative must be associated with exactly one shipping agent organization.
* Required representative details include name, citizen ID, nationality, email, and phone number.

**From the client clarifications:**

> **Question:** Can a representative be associated with multiple organizations?
> >**Answer:** No, each representative must be associated with exactly one shipping agent organization.

> **Question:** What operations are allowed on representatives?
> >**Answer:** Create, update contact information (email/phone), and deactivate. The organization must always have at least one active representative.

> **Question:** Can representative names contain numbers?
> >**Answer:** No, representative names cannot contain numbers and must follow standard naming conventions.

> **Question:** What happens when deactivating the last representative of an organization?
> >**Answer:** The system prevents deactivation of the last representative to ensure the organization always has at least one active representative.

### 1.3. Acceptance Criteria

* **AC1:** Each representative must be associated with exactly one shipping agent organization.
* **AC2:** Required representative details include name, citizen ID, nationality, email, and phone number.
* **AC3:** Representatives can be created, updated (contact info), and deactivated.
* **AC4:** An organization must always have at least one active representative.
* **AC5:** Representative names cannot contain numbers.

### 1.4. Found out Dependencies

* **US2.2.5:** Shipping agent organizations must exist before representatives can be registered.

### 1.5 Input and Output Data

**Input Data:**

* Representative data:
    * Name (no numbers allowed, max 100 characters)
    * Citizen ID (unique within organization)
    * Nationality
    * Email address (valid format)
    * Phone number (valid format)
* Organization identifier (for association)

**Output Data:**

* Representative registration confirmation
* Representative details
* Error messages for validation failures
* Success/failure status for operations
