# US226 - Register and Manage Representatives

## 1. Tests

### Domain Tests (RepresentativeDomainTests.cs)

**Test 1:** Check that constructor creates instance with valid parameters.
```csharp
[Fact]
public void Constructor_WithValidParameters_ShouldCreateInstance()
{
    // Arrange
    string name = "Joao Silva";
    string citizenId = "123456789";
    string nationality = "Portuguese";
    string email = "joao@silva.pt";
    string phone = "+351912345678";

    // Act
    var rep = new Representative(name, citizenId, nationality, email, phone);

    // Assert
    Assert.NotNull(rep);
    Assert.Equal(name, rep.Name);
    Assert.Equal(citizenId, rep.CitizenId.Value);
    Assert.Equal(email, rep.Email.Value);
    Assert.Equal(phone, rep.Phone.Value);
}
```

**Test 2:** Check that constructor throws ArgumentException for invalid name.
```csharp
[Theory]
[InlineData(null)]
[InlineData("")]
[InlineData("    ")]
[InlineData("Nome Com 1 Numero")]
[InlineData("UmNomeMuitoLongoUmNomeMuitoLongoUmNomeMuitoLongoUmNomeMuitoLongoUmNomeMuitoLongoUmNomeMuitoLongoUmNomeMuitoLongo")] // > 100 chars
public void Constructor_WithInvalidName_ShouldThrowArgumentException(string invalidName)
{
    // Act & Assert
    var ex = Assert.Throws<ArgumentException>(() =>
        new Representative(invalidName, "123456", "Portuguese", "valid@email.com", "+351912345678")
    );

    Assert.Contains("Invalid Representative name", ex.Message);
}
```

**Test 3:** Check that UpdateContact method works with valid parameters.
```csharp
[Fact]
public void UpdateContact_WithValidParameters_ShouldUpdateContact()
{
    // Arrange
    var rep = new Representative("Joao Silva", "123456789", "Portuguese", "old@email.com", "+351911111111");
    string newEmail = "new@email.com";
    string newPhone = "+351922222222";

    // Act
    bool result = rep.UpdateContact(newEmail, newPhone);

    // Assert
    Assert.True(result);
    Assert.Equal(newEmail, rep.Email.Value);
    Assert.Equal(newPhone, rep.Phone.Value);
}
```

### Application Service Tests (RepresentativeServiceTests.cs)

**Test 4:** Check that service creates representative successfully.
```csharp
[Fact]
public async Task CreateAsync_WithValidDTO_ShouldReturnDTO()
{
    // Arrange
    var dto = new RepresentativeDTO
    {
        CitizenId = "CIT002",
        Name = "Jane Doe",
        Nationality = "PT",
        Email = "jane@test.com",
        Phone = "+351912345678"
    };
    var errors = new List<string>();

    _mockOrgRepo.Setup(repo => repo.GetOrganizationByIdAsync(It.IsAny<Identifier>()))
        .ReturnsAsync(_testOrg);

    // Act
    var result = await _service.CreateAsync("ORG1234567", dto, errors);

    // Assert
    Assert.NotNull(result);
    Assert.Empty(errors);
    Assert.Equal("CIT002", result.CitizenId);
    _mockOrgRepo.Verify(repo => repo.UpdateOrganizationAsync(It.IsAny<Organization>()), Times.Once);
}
```

**Test 5:** Check that service returns error when representative already exists.
```csharp
[Fact]
public async Task CreateAsync_WhenRepresentativeExists_ShouldReturnNullAndAddError()
{
    // Arrange
    var dto = new RepresentativeDTO
    {
        CitizenId = "111111", // Same as existing representative
        Name = "Duplicate Rep",
        Nationality = "PT",
        Email = "duplicate@test.com",
        Phone = "+351912345678"
    };
    var errors = new List<string>();

    _mockOrgRepo.Setup(repo => repo.GetOrganizationByIdAsync(It.IsAny<Identifier>()))
        .ReturnsAsync(_testOrg);

    // Act
    var result = await _service.CreateAsync("ORG1234567", dto, errors);

    // Assert
    Assert.Null(result);
    Assert.NotEmpty(errors);
    Assert.Contains("Representative already exists", errors.First());
}
```

### Controller Tests (RepresentativeControllerTests.cs)

**Test 6:** Check that controller returns CreatedAtAction for successful creation.
```csharp
[Fact]
public async Task Create_WithValidDTO_ShouldReturnCreatedAtAction()
{
    // Arrange
    var dto = new RepresentativeDTO
    {
        CitizenId = "CIT003",
        Name = "New Rep",
        Nationality = "PT",
        Email = "new@test.com",
        Phone = "+351912345678"
    };
    _mockService.Setup(s => s.CreateAsync(It.IsAny<string>(), It.IsAny<RepresentativeDTO>(), It.IsAny<List<string>>()))
        .ReturnsAsync(dto);

    // Act
    var actionResult = await _controller.Create("ORG1234567", dto);

    // Assert
    var result = Assert.IsType<CreatedAtActionResult>(actionResult.Result);
    Assert.Equal(nameof(_controller.GetById), result.ActionName);
    Assert.Equal(dto.CitizenId, ((RepresentativeDTO)result.Value).CitizenId);
}
```

**Test 7:** Check that controller returns BadRequest for validation errors.
```csharp
[Fact]
public async Task Create_WithInvalidDTO_ShouldReturnBadRequest()
{
    // Arrange
    var dto = new RepresentativeDTO { Name = "Name With 1 Number" };
    var errors = new List<string> { "Invalid representative name" };
    _mockService.Setup(s => s.CreateAsync(It.IsAny<string>(), It.IsAny<RepresentativeDTO>(), It.IsAny<List<string>>()))
        .ReturnsAsync((RepresentativeDTO)null);

    // Act
    var actionResult = await _controller.Create("ORG1234567", dto);

    // Assert
    Assert.IsType<BadRequestObjectResult>(actionResult.Result);
}
```

### System (API Integration) Tests (RepresentativeApiIntegrationTests.cs)

**Test 8:** Check complete representative management flow.
```csharp
[Fact]
public async Task Post_Get_Put_Delete_Representative_E2E_Flow()
{
    // --- 1. POST (Create) ---
    var createDto = new RepresentativeDTO
    {
        CitizenId = "CIT999",
        Name = "Integration Test Rep",
        Nationality = "PT",
        Email = "integration@test.com",
        Phone = "+351912345678"
    };

    var postResponse = await _client.PostAsJsonAsync("/api/Organization/ORG1234567/Representative", createDto);
    Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode);

    // --- 2. GET (Verify Creation) ---
    var createdRep = await postResponse.Content.ReadFromJsonAsync<RepresentativeDTO>();
    var getResponse = await _client.GetAsync($"/api/Organization/ORG1234567/Representative/{createdRep.CitizenId}");
    Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);

    // --- 3. PUT (Update Contact) ---
    var updateDto = new RepresentativeDTO
    {
        Email = "updated@test.com",
        Phone = "+351987654321"
    };
    var putResponse = await _client.PutAsJsonAsync($"/api/Organization/ORG1234567/Representative/{createdRep.CitizenId}", updateDto);
    Assert.Equal(HttpStatusCode.OK, putResponse.StatusCode);

    // --- 4. DELETE (Deactivate) ---
    var deleteResponse = await _client.DeleteAsync($"/api/Organization/ORG1234567/Representative/{createdRep.CitizenId}");
    Assert.Equal(HttpStatusCode.OK, deleteResponse.StatusCode);
}
```

## 2. Construction (Implementation)

### Domain Layer (Representative.cs)
Represents an entity within the Organization aggregate. Contains business logic and validation rules.

```csharp
namespace Domain.Model.ShippingAgent;
public class Representative : IRepresentative
{
    [Key]
    private CitizenId _citizenId;
    public CitizenId CitizenId => _citizenId;

    private string _name;
    public string Name => _name;

    private Nationality _nationality;
    public Nationality Nationality => _nationality;

    private Email _email;
    public Email Email => _email;

    private Phone _phone;
    public Phone Phone => _phone;

    private Representative() { } // EF Core

    public Representative(string name, string citizenIdValue, string nationalityValue, string emailValue, string phoneValue)
    {
        // Validation logic
        if (!IsValidName(name))
        {
            throw new ArgumentException("Invalid Representative name.", nameof(name));
        }

        // Create Value Objects (they validate themselves)
        _citizenId = new CitizenId(citizenIdValue);
        _nationality = new Nationality(nationalityValue);
        _email = new Email(emailValue);
        _phone = new Phone(phoneValue);

        _name = name;
    }

    private static bool IsValidName(string name)
    {
        return !(string.IsNullOrWhiteSpace(name) ||
                 name.Length > 100 ||
                 ContainsAny(name, ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]));
    }

    public bool UpdateContact(string emailValue, string phoneValue)
    {
        try
        {
            _email = new Email(emailValue);
            _phone = new Phone(phoneValue);
            return true;
        }
        catch (ArgumentException) { return false; }
    }

    // Interface implementation
    public CitizenId GetId() => this.CitizenId;
    public string GetName() => this.Name;
    public CitizenId GetCitizenId() => this.CitizenId;
    public Nationality GetNationality() => this.Nationality;
    public Email GetEmail() => this.Email;
    public Phone GetPhone() => this.Phone;
}
```

### Application Layer (RepresentativeService.cs)
Coordinates the application logic, orchestrating calls to the domain and repository.

```csharp
namespace Application.Services.ShippingAgent;
public class RepresentativeService : IRepresentativeService
{
    private readonly IOrganizationRepository _organizationRepository;

    public RepresentativeService(IOrganizationRepository organizationRepository)
    {
        _organizationRepository = organizationRepository;
    }

    public async Task<IEnumerable<RepresentativeDTO>> GetByOrganizationAsync(string organizationIdentifier)
    {
        // 1. Load organization
        // 2. Get representatives from aggregate
        // 3. Convert to DTOs and return
    }

    public async Task<RepresentativeDTO?> GetByIdAsync(string organizationIdentifier, string citizenId)
    {
        // 1. Load organization
        // 2. Find representative by citizen ID
        // 3. Convert to DTO and return
    }

    public async Task<RepresentativeDTO?> CreateAsync(string organizationIdentifier, RepresentativeDTO dto, List<string> errors)
    {
        // 1. Load organization
        // 2. Check if representative already exists
        // 3. Create new representative
        // 4. Add to organization aggregate
        // 5. Save organization
        // 6. Convert to DTO and return
    }

    public async Task<bool> UpdateContactAsync(string organizationIdentifier, string citizenId, RepresentativeDTO dto, List<string> errors)
    {
        // 1. Load organization
        // 2. Find representative
        // 3. Update contact information
        // 4. Save organization
        // 5. Return success status
    }

    public async Task<bool> DeactivateAsync(string organizationIdentifier, string citizenId, List<string> errors)
    {
        // 1. Load organization
        // 2. Check if it's the last representative
        // 3. Remove representative from aggregate
        // 4. Save organization
        // 5. Return success status
    }
}
```

### Infrastructure Layer (OrganizationRepository.cs)
Implements the repository interface. Handles data mapping between the Domain Entity (Organization) and the Data Model (OrganizationDataModel).

```csharp
namespace DataModel.Repository.ShippingAgent;
public class OrganizationRepository : GenericRepository<Organization>, IOrganizationRepository
{
    private readonly OrganizationMapper _organizationMapper;
    private readonly IOrganizationFactory _organizationFactory;

    public OrganizationRepository(PiraeusPortContext context, IOrganizationFactory factory) : base(context!) { ... }

    public async Task<Organization?> GetOrganizationByIdAsync(Identifier id)
    {
        // 1. Get DataModel from _context (e.g., EF)
        // 2. Use Mapper to convert DataModel to Domain Entity
        // 3. Return Domain Entity
    }

    public async Task<Organization> UpdateOrganizationAsync(Organization organization)
    {
        // 1. Find existing DataModel in _context
        // 2. Use Mapper to update the tracked DataModel fields from the Domain Entity
        // 3. SaveChangesAsync
        // 4. Return Domain Entity
    }

    public async Task<bool> OrganizationExistsAsync(Identifier id) { ... }
    public async Task<IEnumerable<Organization>> GetOrganizationsAsync() { ... }
}
```

### Interface Layer (RepresentativeController.cs)
API Controller (Endpoint). Handles HTTP requests, calls the Application Service, and returns HTTP responses.

```csharp
namespace WebApi.Controllers.ShippingAgent;

[ApiController]
public class RepresentativeController : ControllerBase
{
    private readonly IRepresentativeService _service;

    public RepresentativeController(IRepresentativeService service) { ... }

    // GET: api/Organization/{organizationIdentifier}/Representative
    [HttpGet("api/Organization/{organizationIdentifier}/Representative")]
    public async Task<ActionResult<IEnumerable<RepresentativeDTO>>> GetAll(string organizationIdentifier)
    {
        // 1. Call service
        // 2. Check result: return Ok (200) or BadRequest (400)
    }

    // GET: api/Organization/{organizationIdentifier}/Representative/{citizenId}
    [HttpGet("api/Organization/{organizationIdentifier}/Representative/{citizenId}")]
    public async Task<ActionResult<RepresentativeDTO>> GetById(string organizationIdentifier, string citizenId)
    {
        // 1. Call service
        // 2. Check result: return Ok (200) or NotFound (404)
    }

    // POST: api/Organization/{organizationIdentifier}/Representative
    [HttpPost("api/Organization/{organizationIdentifier}/Representative")]
    public async Task<ActionResult<RepresentativeDTO>> Create(string organizationIdentifier, [FromBody] RepresentativeDTO dto)
    {
        // 1. Call service
        // 2. Check result: return CreatedAtAction (201) or BadRequest (400)
    }

    // PUT: api/Organization/{organizationIdentifier}/Representative/{citizenId}
    [HttpPut("api/Organization/{organizationIdentifier}/Representative/{citizenId}")]
    public async Task<ActionResult<RepresentativeDTO>> UpdateContact(string organizationIdentifier, string citizenId, [FromBody] RepresentativeDTO dto)
    {
        // 1. Call service
        // 2. Check result: return Ok (200) or BadRequest (400)
    }

    // DELETE: api/Organization/{organizationIdentifier}/Representative/{citizenId}
    [HttpDelete("api/Organization/{organizationIdentifier}/Representative/{citizenId}")]
    public async Task<ActionResult> Deactivate(string organizationIdentifier, string citizenId)
    {
        // 1. Call service
        // 2. Check result: return Ok (200) or BadRequest (400)
    }
}
```

## 3. Integration and Demo

* New API endpoints are available under /api/Organization/{organizationIdentifier}/Representative.
* CRUD operations are supported: POST (create), GET (all, by citizen ID), PUT (update contact), DELETE (deactivate).
* The implementation follows the Onion Architecture with DDD principles.
* Representatives are managed within the Organization aggregate context.
* Validation errors from the Domain layer (e.g., invalid name, duplicate citizen ID) are correctly passed up to the API and returned as BadRequest (400).

## 4. Observations

* The implementation follows DDD principles with a clear separation of concerns (Domain, Application, Infrastructure, Interface).
* Key design patterns used:
    - Repository & Unit of Work: To abstract data access and manage transactions.
    - DTO (Data Transfer Object): To decouple the API layer from the Domain model (RepresentativeDTO).
    - Factory: To ensure domain entities (Representative) are always created in a valid state.
    - Mapper: To convert between Domain Entities and Infrastructure Data Models.
    - Aggregate Root: Representatives are managed through the Organization aggregate.
* All business logic and validation rules are centralized in the Representative.cs domain entity, ensuring aggregate consistency.
* The Representative entity is part of the Organization aggregate, ensuring referential integrity and business rule enforcement.
* Nested routing is used to maintain the relationship between organizations and their representatives.
