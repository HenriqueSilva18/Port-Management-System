# US2.2.7. - Approve/Reject Notifications

## 1. Requirements Engineering

### 1.1. User Story Description

As a **Port Authority Officer**, I want to **review pending Vessel Visit Notifications and approve or reject them**, so that docking schedules remain under port control.

### 1.2. Customer Specifications and Clarifications

**From the specifications document:**

* When a notification is approved, the officer must assign a (temporarily) dock on which the vessel should berth.
* When a notification is rejected, the officer must provide a reason for rejection (e.g., information is missing).
* If rejected, the shipping agent representative might review/update the notification for further new decision.
* All decisions (approve/reject) must be logged with timestamp, officer ID, and decision outcome for auditing purposes.

**From the client clarifications:**

> **Question:** Knowing that a Vessel Visit Notification (VVN) can be modified after being rejected (and this may happen multiple times for the same VVN), is it necessary for the system to store the information of the VVN for each update stage it goes through? I am not referring to the log with timestamp, officer ID, and decision outcome for auditing purposes, but rather to the VVN’s actual information, so that in the case of historical review, one can know the VVN’s details at each of its stages.
>> **Answer:** It would be a nice feature. I'll only consider it later, as a system improvement.

### 1.3. Acceptance Criteria

* **AC1:** When a notification is approved, the officer must assign a (temporarily) dock on which the
  vessel should berth.
* **AC2:** When a notification is rejected, the officer must provide a reason for rejection (e.g.,
  information is missing).
* **AC3:** If rejected, the shipping agent representative might review / update the notification for
  further new decision.
* **AC4:** All decisions (approve/reject) must be logged with timestamp, officer ID, and decision
  outcome for auditing purposes

### 1.4. Found out Dependencies

* There is a dependency on "US2.2.2 - Register Vessel Visit Notification" as notifications must exist before being approved/rejected.
* There is a dependency on "US2.2.3 - Register/Update Docks" as docks must exist before being assigned to approved notifications.
* There is a dependency on vessel type registration as vessel types must exist to validate dock compatibility.

### 1.5 Input and Output Data

**Input Data for Approve:**
* Selected data:
  * notification ID
  * officer ID
  * assigned dock ID

**Input Data for Reject:**
* Selected data:
  * notification ID
  * officer ID
* Typed data:
  * rejection reason

**Output Data:**
* Updated notification with new status (APPROVED or REJECTED)
* Decision log entry with timestamp, officer ID, outcome, and reason/dock info
* (In)Success of the operation

