# US2211 - Manage Staff Members

## 1. Tests

### Domain Tests (StaffMemberDomainTests.cs) - Core Business Logic Validation

The domain tests are the foundation of consistency, ensuring that the **StaffMember Aggregate Root** adheres to all business invariants and integrity rules.

| Test ID     | Method Name                                                                 | Objective & Implementation Detail                                                                                                                                                                              | Domain Invariant Checked                                            |
|:------------|:----------------------------------------------------------------------------|:---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|:--------------------------------------------------------------------|
| **Test 1**  | Constructor\_WithValidParameters\_ShouldCreateInstance                      | **Successful Creation (Happy Path):** Verifies that a valid instance is created and that all properties (`MecanographicNumber`, `Name`, `Email`, `CurrentStatus`) are correctly assigned their initial values. | Entity must be created in a fully valid state.                      |
| **Test 2**  | Constructor\_WithInvalidName\_ShouldThrowArgumentException                  | **Critical Validation:** Tests the constructor validation against invalid string states (`null`, `""`, `"   "`) to ensure the Name property is mandatory.                                                      | Name cannot be null, empty, or whitespace.                          |
| **Test 3**  | Constructor\_WithInvalidEmail\_ShouldThrowArgumentException                 | **Format Validation:** Confirms that email format validation (likely implemented via a Value Object) is applied at creation, rejecting malformed inputs.                                                       | Email must conform to a valid format (e.g., `user@domain.com`).     |
| **Test 4**  | Constructor\_WithInvalidMecanographicIdFormat\_ShouldThrowArgumentException | **Value Object Integrity:** Tests the underlying `Identifier` VO to ensure the strict `LLLNNNNNNN` format rule for the Mecanographic Number is enforced during construction.                                   | The Mecanographic Number must comply with the strict system format. |
| **Test 5**  | UpdateDetails\_WithValidParameters\_ShouldUpdateAllMutableProperties        | **Update Happy Path:** Verifies that the designated business method for updates (`UpdateDetails`) successfully modifies all mutable attributes (`Name`, `Email`, `Phone`, `CurrentStatus`) when data is valid. | Entity state can be reliably updated via defined business actions.  |
| **Test 6**  | UpdateDetails\_ShouldPreserveMecanographicIdImmutability                    | **CRITICAL Immutability Check:** Ensures that calling `UpdateDetails` does **not** change the `MecanographicNumber`, protecting the Aggregate Root's identity throughout its lifecycle.                        | The identity of the Aggregate Root must be immutable.               |
| **Test 7**  | UpdateDetails\_WithInvalidEmail\_ShouldThrowArgumentExceptionAndNotUpdate   | **Atomic State Transition:** If the update fails (e.g., due to an invalid email), this ensures the original state of all properties is preserved (all or nothing update).                                      | State transitions must be atomic.                                   |
| **Test 8**  | AddQualification\_ShouldAddQualificationToList                              | **Collection Management (Add Success):** Confirms a new, valid `Qualification` entity is successfully added to the staff member's collection.                                                                  | Qualifications are successfully added.                              |
| **Test 9**  | AddQualification\_ShouldReturnFalseIfQualificationAlreadyExists             | **Collection Invariant (Duplicate Prevention):** Verifies the business rule that prevents adding the same qualification twice (checked by the qualification's unique code/identifier).                         | The list of qualifications cannot contain duplicates.               |
| **Test 10** | RemoveQualification\_ShouldRemoveExistingQualification                      | **Collection Management (Remove Success):** Confirms an existing `Qualification` can be successfully removed from the collection.                                                                              | Qualifications must be removable from the staff member.             |
| **Test 11** | RemoveQualification\_ShouldReturnFalseIfQualificationDoesNotExist           | **Collection Invariant (Remove Failure):** Ensures that attempting to remove a non-existent qualification fails gracefully, returning `false` and not altering the list.                                       | Only existing qualifications can be removed.                        |

---

### Application Service Tests (StaffMemberServiceTests.cs) - Orchestration and Transaction Management

The application service tests verify the coordination logic between the domain, the repository, and the unit of work.

| Test ID | Method Name | Objective & Integration | Verification |
| :--- | :--- | :--- | :--- |
| **Test 12** | CreateStaffMemberAsync\_WithValidDTO\_ShouldReturnDTO | **Successful Transaction:** Verifies that the service checks for non-existence, uses the `Factory` to create the domain entity, calls `Repo.Add()`, and successfully commits the transaction (`UnitOfWork.CompleteAsync()`). | Repository and UnitOfWork mocks are verified to be called exactly once. |
| **Test 13** | CreateStaffMemberAsync\_WhenNumberAlreadyExists\_ShouldReturnNullAndAddError | **Business Rule Violation:** Tests the prevention of duplicate creation. Verifies that the service returns `null` and adds an error message, ensuring the `Repo.Add()` method is **never** called. | `Repo.Add()` is verified to be called `Times.Never`. |
| **Test 14** | UpdateStaffMemberAsync\_WhenNotFound\_ShouldReturnNull | **Persistence Failure:** Confirms that if the Repository returns `null` (Staff Member not found), the service gracefully returns `null` without attempting any domain or unit of work operation. | `UnitOfWork.CompleteAsync()` is verified to be called `Times.Never`. |
| **Test 15** | UpdateStaffMemberAsync\_WithValidDetails\_ShouldReturnDTO | **Successful Update Flow:** Verifies that the entity is retrieved, the domain method (`UpdateDetails`) is called, and the update is persisted by calling `UnitOfWork.CompleteAsync()`. | `UnitOfWork.CompleteAsync()` is verified to be called once. |

---

### Controller Tests (StaffMemberControllerTests.cs) - API Contract and HTTP Response Mapping

These tests ensure the API layer correctly handles HTTP requests and maps the Application Service results to the appropriate HTTP status codes.

| Test ID | Method Name | Objective | Service Result Mapping | HTTP Status Code |
| :--- | :--- | :--- | :--- | :--- |
| **Test 16** | CreateStaffMember\_WithValidDTO\_ShouldReturnCreatedAtAction | Successful creation of a new resource. | DTO returned by Service. | **201 CreatedAtAction**. |
| **Test 17** | CreateStaffMember\_WithInvalidDTO\_ShouldReturnBadRequest | Creation fails due to business/domain validation (e.g., duplicate ID). | `null` returned by Service with populated error list. | **400 Bad Request**. |
| **Test 18** | GetStaffMemberByNumber\_WhenFound\_ShouldReturnOk | Successful retrieval of an existing resource. | DTO returned by Service. | **200 OK**. |
| **Test 19** | GetStaffMemberByNumber\_WhenNotFound\_ShouldReturnNotFound | Retrieval fails because the resource does not exist. | `null` returned by Service. | **404 Not Found**. |
| **Test 20** | UpdateStaffMember\_WithValidDTO\_ShouldReturnOk | Successful update of an existing resource. | Updated DTO returned by Service. | **200 OK**. |

---

## 2. Construction (Implementation)

### Domain Layer (StaffMember.cs)
The **StaffMember** is the Aggregate Root, encapsulating all transactional logic and maintaining consistency.

* **Identity Management:** The `MecanographicNumber` is the unique key and is marked as immutable, ensuring its integrity throughout the entity's lifetime.
* **Encapsulation of State Change:** All changes to mutable properties (`Name`, `Email`, `Phone`, `CurrentStatus`) must occur via the `UpdateDetails` method, enforcing validation before state alteration (Atomic Update).
* **Value Object Usage:** Relies on the `Identifier` Value Object to validate the format of the `MecanographicNumber` during construction.
* **Collection Invariants:** Methods like `AddQualification` and `RemoveQualification` manage the internal `Qualifications` collection, applying the business rule to prevent duplicates.

### Application Layer (StaffMemberService.cs)
The Service layer implements the transaction script for business workflows.

* **Dependencies:** Injectable dependencies on `IUnitOfWork`, `IStaffMemberRepository`, and `IStaffMemberFactory`.
* **Create Flow:** Orchestrates the existence check, entity creation via the Factory (catching domain validation exceptions), repository addition, and unit of work commitment.
* **Update Flow:** Retrieves the current entity, delegates the business action to the entity's `UpdateDetails` method, and persists the changes via the repository and unit of work.
* **Error Handling:** Captures domain layer exceptions and business rule violations and returns them to the Presentation layer via the `errorMessages` list.

### Infrastructure Layer (StaffMemberRepository.cs)
The Infrastructure layer is responsible for data persistence and mapping.

* **Technology Abstraction:** Implements `IStaffMemberRepository`, abstracting the data access technology (e.g., Entity Framework Core) from the Application layer.
* **Mapping:** Uses a dedicated `StaffMemberMapper` to translate between the Domain Entity (`StaffMember`) and the data persistence model.
* **Retrieval:** Provides specialized retrieval methods, such as `GetByNumberAsync`, to efficiently load the Aggregate Root.

### Interface Layer (StaffMemberController.cs)
The API Controller manages the external interface and communication protocol.

* **Dependencies:** `IStaffMemberService`.
* **Routing:** Defines API routes (`/api/StaffMember`, `/{number}`, etc.).
* **Request/Response Mapping:** Converts incoming JSON requests into DTOs and maps the service results back into appropriate HTTP responses.
* **Error Reporting:** Responsible for formatting the list of errors returned by the Service layer into a standardized **400 Bad Request** payload.

## 3. Integration and Demo

* **API Coverage:** Comprehensive CRUD (Create, Read, Update) endpoints are exposed at `/api/StaffMember`.
* **Architectural Compliance:** The implementation strictly follows the Onion Architecture / DDD principles, with the Domain layer being the core source of truth.
* **Demo Scenario:** A successful end-to-end flow would involve POST (create) followed by a GET (retrieve) using the Mecanographic Number, demonstrating correct data persistence and retrieval.

## 4. Observations

* **DDD Focus:** All business logic, especially validation rules and state change mechanisms, is correctly isolated within the `StaffMember` domain entity.
* **Decoupling:** The use of DTOs prevents the Domain model from being directly exposed or manipulated by the API.
* **Error Flow:** The error handling is robust, ensuring domain validation failures are systematically communicated up the layers to result in a descriptive **400 Bad Request** to the end-user.