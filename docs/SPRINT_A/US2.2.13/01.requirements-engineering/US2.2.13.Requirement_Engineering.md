[# US2.2.13 – Register and Manage Qualifications

## 1. Requirements Engineering

### 1.1. User Story Description
As a **Logistics Operator**, I want to **register and manage qualifications (create, update)**, so that staff members and physical resources can be consistently associated with the correct skills and certifications required for port operations.

---

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**
- Each qualification must include a **unique code** and a **descriptive name** (e.g., “STS Crane Operator”, “Truck Driver”).
- Qualifications must be **searchable and filterable** by code or name.
- A qualification must **exist before** it can be assigned to **staff members** or **physical resources**.

**From the client clarifications:**
> **Question:** Could you please clarify the business rules for qualifications’ codes and names? Specifically, is the code format always predefined (e.g., Q-000) or should users be free to choose any format?  
> **Answer:** Let's keep it simple:
>> Code: alphanumeric, with a maximum length of 15;  
>>Description: free text with at least two words and a maximum length of 150.

> **Question:** Can different qualifications share the same name but have different codes, or must names be unique as well?  
> **Answer:** No, both code and name must be unique.

> **Question:** Should all codes follow the same pattern, or can multiple formats coexist?  
> **Answer:** Users are free to choose any alphanumeric format, as long as it respects the 15-character limit.

> **Question:** Should a staff member always have at least one qualification?  
> **Answer:** A staff member might have no qualifications at all.

> **Question:** Can a staff member have multiple qualifications?  
> **Answer:** Yes, a staff member might have several qualifications.

> **Question:** Must every physical resource have an associated qualification?  
> **Answer:** No, a physical resource may require no qualifications to be operated.

> **Question:** When performing an update, is it possible to change the code, the name, or both?  
> **Answer:** Both are updatable. However, you need to ensure that:
> 1. The code remains unique;
> 2. Existing relationships of either resources and/or of staff to qualifications must remain valid.

---

### 1.3. Acceptance Criteria
- **AC1:** Each qualification has a **unique alphanumeric `code` (≤ 15 chars)**.
- **AC2:** Each qualification has a **`name`/description** with **2–150 characters** and **at least two words**.
- **AC3:** It must be possible to **create** and **update** qualifications (including changing code and/or name).
- **AC4:** On **update**, integrity of existing relationships with staff/resources is **preserved**.
- **AC5:** Qualifications are **searchable and filterable** by **code** or **name**.
- **AC6:** A qualification must **exist before** it can be assigned to staff or resources.

---

### 1.4. Found Out Dependencies
- **US2.2.11 – Register and Manage Staff Members:** staff may reference existing qualifications.
- **US2.2.12 – Register and Manage Physical Resources:** resources may reference existing qualifications.

---

### 1.5. Input and Output Data

**Input Data (typed):**
- `code` (string, alphanumeric, max 15; **unique**)
- `name` (string, 2–150 chars; at least two words; **nique**)

**Output Data:**
- Confirmation of operation success/failure.
- On queries: list of qualifications (supporting **filter by code or name**).

---

### 1.6. System Sequence Diagrams (SSD)
**Create (Register) Qualification**  
![US2.2.13-Register](svg/US2.2.13-Register.svg)

**Update Qualification**  
![US2.2.13-Update](svg/US2.2.13-Update.svg)]()