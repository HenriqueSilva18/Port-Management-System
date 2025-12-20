# US2211 - Manage Staff Members

## 1. Tests

---

### Domain Tests (StaffMemberDomainTests.cs) - Core Business Logic Validation

The domain tests are the foundation of consistency, ensuring that the **StaffMember Aggregate Root** adheres to all business invariants and integrity rules.

| Test ID | Method Name | Objective & Implementation Detail | Domain Invariant Checked |
| :--- | :--- | :--- | :--- |
| **Test 1** | Constructor\_WithValidParameters\_ShouldCreateInstance | **Successful Creation (Happy Path):** Verifies that a valid instance is created and that all properties (`MecanographicNumber`, `Name`, `Email`, `CurrentStatus`) are correctly assigned their initial values. | Entity must be created in a fully valid state. |
| **Test 2** | Constructor\_WithInvalidName\_ShouldThrowArgumentException | **Critical Validation:** Tests the constructor validation against invalid string states (`null`, `""`, `"   "`) to ensure the Name property is mandatory. | Name cannot be null, empty, or whitespace. |
| **Test 3** | Constructor\_WithInvalidEmail\_ShouldThrowArgumentException | **Format Validation:** Confirms that email format validation (likely implemented via a Value Object) is applied at creation, rejecting malformed inputs. | Email must conform to a valid format (e.g., `user@domain.com`). |
| **Test 4** | Constructor\_WithInvalidMecanographicIdFormat\_ShouldThrowArgumentException | **Value Object Integrity:** Tests the underlying `Identifier` VO to ensure the strict `LLLNNNNNNN` format rule for the Mecanographic Number is enforced during construction. | The Mecanographic Number must comply with the strict system format. |
| **Test 5** | UpdateDetails\_WithValidParameters\_ShouldUpdateAllMutableProperties | **Update Happy Path:** Verifies that the designated business method for updates (`UpdateDetails`) successfully modifies all mutable attributes (`Name`, `Email`, `Phone`, `CurrentStatus`) when data is valid. | Entity state can be reliably updated via defined business actions. |
| **Test 6** | UpdateDetails\_ShouldPreserveMecanographicIdImmutability | **CRITICAL Immutability Check:** Ensures that calling `UpdateDetails` does **not** change the `MecanographicNumber`, protecting the Aggregate Root's identity throughout its lifecycle. | The identity of the Aggregate Root must be immutable. |
| **Test 7** | UpdateDetails\_WithInvalidEmail\_ShouldThrowArgumentExceptionAndNotUpdate | **Atomic State Transition:** If the update fails (e.g., due to an invalid email), this ensures the original state of all properties is preserved (all or nothing update). | State transitions must be atomic. |
| **Test 8** | AddQualification\_ShouldAddQualificationToList | **Collection Management (Add Success):** Confirms a new, valid `Qualification` entity is successfully added to the staff member's collection. | Qualifications are successfully added. |
| **Test 9** | AddQualification\_ShouldReturnFalseIfQualificationAlreadyExists | **Collection Invariant (Duplicate Prevention):** Verifies the business rule that prevents adding the same qualification twice (checked by the qualification's unique code/identifier). | The list of qualifications cannot contain duplicates. |
| **Test 10** | RemoveQualification\_ShouldRemoveExistingQualification | **Collection Management (Remove Success):** Confirms an existing `Qualification` can be successfully removed from the collection. | Qualifications must be removable from the staff member. |
| **Test 11** | RemoveQualification\_ShouldReturnFalseIfQualificationDoesNotExist | **Collection Invariant (Remove Failure):** Ensures that attempting to remove a non-existent qualification fails gracefully, returning `false` and not altering the list. | Only existing qualifications can be removed. |

---

### Application Service Tests (StaffMemberServiceTests.cs) - Orchestration and Transaction Management

The application service tests verify the coordination logic between the domain, the repository, and the unit of work. **The service now uses `ArgumentException` to signal business rule violations.**

| Test ID | Method Name | Objective & Integration | Service Behavior |
| :--- | :--- | :--- | :--- |
| **Test 12** | CreateStaffMemberAsync\_WithValidDTO\_ShouldReturnDTO | **Successful Transaction:** Orchestrates the existence check, factory creation, repository addition, and unit of work commitment. | Returns the created DTO. Verifies `Repo.AddAsync` and `UoW.CompleteAsync` called once. |
| **Test 13** | CreateStaffMemberAsync\_WhenNumberAlreadyExists\_ShouldThrowArgumentException | **Duplicate Creation:** Verifies that the service throws `ArgumentException` if the Mecanographic Number already exists. | Throws `ArgumentException`. Verifies `Repo.AddAsync` and `UoW.CompleteAsync` called `Times.Never`. |
| **Test 14** | CreateStaffMemberAsync\_WithInvalidStatusString\_ShouldThrowArgumentException | **DTO Conversion Failure:** Tests the service's ability to reject DTOs where string properties (like `CurrentStatus`) fail conversion to domain types (Enums). | Throws `ArgumentException` during enum parsing. |
| **Test 15** | UpdateStaffMemberAsync\_WhenStaffMemberNotFound\_ShouldReturnNull | **Persistence Failure (Update):** Confirms that if the Repository returns `null`, the service gracefully returns `null` without calling the domain or persisting changes. | Returns `null`. Verifies `UoW.CompleteAsync` called `Times.Never`. |
| **Test 16** | UpdateStaffMemberAsync\_WithValidDetails\_ShouldReturnUpdatedDTO | **Successful Update Flow:** Verifies retrieval, delegation to `Factory.Update` (which uses domain methods), and persistence of changes. | Returns the updated DTO. Verifies `Repo.Update` and `UoW.CompleteAsync` called once. |
| **Test 17** | AddQualificationToStaffMemberAsync\_WhenQualificationNotFound\_ShouldThrowArgumentException | **Relationship Integrity:** Checks that adding a qualification fails if the qualification entity itself is not found in the Qualification Repository. | Throws `ArgumentException`. Verifies `UoW.CompleteAsync` called `Times.Never`. |
| **Test 18** | RemoveQualificationFromStaffMemberAsync\_WhenQualificationNotHeld\_ShouldThrowArgumentException | **Relationship Invariant:** Checks that removing a qualification fails if the domain entity's `RemoveQualification` method returns `false`. | Throws `ArgumentException`. Verifies `UoW.CompleteAsync` called `Times.Never`. |

---

### Controller Tests (StaffMemberControllerTests.cs) - API Contract and HTTP Response Mapping

These unit tests ensure the API layer correctly handles HTTP requests and maps the Application Service results (**DTOs, `null`, or Exceptions**) to the appropriate HTTP status codes.

| Test ID | Method Name | Service Outcome | Expected HTTP Status Code | Verification Detail |
| :--- | :--- | :--- | :--- | :--- |
| **Test 19** | CreateStaffMember\_WithValidDTO\_ShouldReturnCreatedAtAction | Returns DTO | **201 CreatedAtAction** | Verifies `Location` header points to `GetStaffMemberByNumber`. |
| **Test 20** | CreateStaffMember\_WhenServiceThrowsArgumentException\_ShouldReturnBadRequest | Throws `ArgumentException` | **400 Bad Request** | Verifies the response body contains the exception message. |
| **Test 21** | GetStaffMemberByNumber\_WhenFound\_ShouldReturnOk | Returns DTO | **200 OK** | Verifies DTO is returned in the response body. |
| **Test 22** | GetStaffMemberByNumber\_WhenNotFound\_ShouldReturnNotFound | Returns `null` | **404 Not Found** | Verifies `NotFoundObjectResult`. |
| **Test 23** | UpdateStaffMember\_WhenStaffMemberNotFound\_ShouldReturnNotFound | Returns `null` | **404 Not Found** | Verifies `NotFoundObjectResult`. |
| **Test 24** | AddQualification\_WhenQualificationIsInvalid\_ShouldReturnBadRequest | Throws `ArgumentException` | **400 Bad Request** | Maps domain/service failure (e.g., qualification already exists) to Bad Request. |
| **Test 25** | DeleteStaffMember\_ShouldReturnNoContent | Returns `true` | **204 No Content** | Verifies successful deletion. |

---

### Integration Tests (StaffMemberApiIntegrationTests.cs) - End-to-End System Flow

These tests verify the entire stack (API, Controller, Service, Domain, Infrastructure/Database) works correctly together via HTTP requests to the in-memory test server.

| Test ID | Method Name | Flow Covered | Expected HTTP Status Code | Objective |
| :--- | :--- | :--- | :--- | :--- |
| **Test 26** | Post\_Get\_Put\_Delete\_StaffMember\_E2E\_Flow | **Full CRUD Lifecycle** | **201, 200, 200, 204** | Confirms successful creation, retrieval, update, and deletion of a Staff Member. |
| **Test 27** | Post\_DuplicateStaffMember\_ShouldReturnBadRequest | **POST Failure** | **400 Bad Request** | Verifies the system correctly prevents duplicate creation based on Mecanographic Number. |
| **Test 28** | Get\_NonExistentStaffMember\_ShouldReturnNotFound | **GET Failure** | **404 Not Found** | Confirms the correct response when requesting a resource that was never created or has been deleted. |
| **Test 29** | AddQualification\_WithInvalidQualificationCode\_ShouldReturnBadRequest | **Relationship Failure** | **400 Bad Request** | Tests the API's ability to handle the service's `ArgumentException` when trying to link a non-existent qualification. |
| **Test 30** | AddQualification\_ToNonExistentStaffMember\_ShouldReturnNotFound | **Relationship Failure** | **404 Not Found** | Tests the API's ability to identify if the Staff Member (target resource) does not exist before attempting the link operation. |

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
* **Error Handling:** **Captures domain layer exceptions and business rule violations and re-throws them as `ArgumentException` to the Presentation layer.**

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
* **Error Reporting:** **Uses `try-catch` blocks to capture `ArgumentException` from the Service layer and translates them into descriptive `400 Bad Request` responses.**

## 3. Integration and Demo

* **API Coverage:** Comprehensive CRUD (Create, Read, Update, Delete) and relationship management endpoints are exposed at `/api/StaffMember`.
* **Architectural Compliance:** The implementation strictly follows the Onion Architecture / DDD principles, with the Domain layer being the core source of truth.
* **Demo Scenario:** A successful end-to-end flow would involve POST (create), GET (retrieve), PUT (update), and DELETE (remove), demonstrating correct data persistence and transaction management across all layers.

## 4. Observations

* **DDD Focus:** All business logic, especially validation rules and state change mechanisms, is correctly isolated within the `StaffMember` domain entity.
* **Decoupling:** The use of DTOs prevents the Domain model from being directly exposed or manipulated by the API.
* **Error Flow:** The error handling is robust, ensuring domain validation and business rule failures signaled by `ArgumentException` are systematically communicated up the layers to result in a descriptive **400 Bad Request** to the end-user.
