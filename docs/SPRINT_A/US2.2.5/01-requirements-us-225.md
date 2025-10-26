# US2.2.5 - Register New Shipping Agent Organizations

## 1. Requirements Engineering

### 1.1. User Story Description

As a **Port Authority Officer**, I want to **register new shipping agent organizations**, so that they can operate within the port's digital system.

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**

* Each organization must have at least an identifier, legal and alternative names, an address, its tax number.
* Each organization must include at least one representative at the time of registration.
* Representatives must be registered with name, citizen ID, nationality, email, and phone number. Email and phone number are used for system notifications, including approval decisions and the authentication process.

**From the client clarifications:**

> **Question:** Can an organization have multiple representatives?
> >**Answer:** Yes, an organization can have multiple representatives, but it must have at least one at the time of registration.

> **Question:** What validation rules apply to representative information?
> >**Answer:** Representative names cannot contain numbers, citizen IDs must be unique within the organization, and email/phone must follow standard formats.

### 1.3. Acceptance Criteria

* **AC1:** Each organization must have at least an identifier, legal and alternative names, an address, its tax number.
* **AC2:** Each organization must include at least one representative at the time of registration.
* **AC3:** Representatives must be registered with name, citizen ID, nationality, email, and phone number.
* **AC4:** Email and phone number are used for system notifications, including approval decisions and the authentication process.

### 1.4. Found out Dependencies

* n/a

### 1.5 Input and Output Data

**Input Data:**

* Organization data:
    * Organization identifier (must start with "ORG")
    * Legal name
    * Alternative name
    * Tax number
    * Address (street, city, postal code, country)
* Representative data (at least one):
    * Name (no numbers allowed)
    * Citizen ID (unique within organization)
    * Nationality
    * Email address
    * Phone number

**Output Data:**

* Organization registration confirmation
* Organization details with associated representatives
* Error messages for validation failures

