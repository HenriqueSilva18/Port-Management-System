# US225 - Register New Shipping Agent Organizations

## 1. Tests

### Domain Tests (OrganizationDomainTests.cs)

**Test 1:** Check that constructor creates instance with valid parameters.
```csharp
[Fact]
public void Constructor_WithValidParameters_ShouldCreateInstance()
{
    // Arrange
    var reps = new List<Representative> { MakeRepresentative("CIT001", "Rep A") };
    var address = MakeAddress();

    // Act
    var org = new Organization("ORG1234567", "Legal Name Org", "Alt Name", "999999990", address, reps);

    // Assert
    Assert.NotNull(org);
    Assert.Equal("ORG1234567", org.Id.Value);
    Assert.Single(org.GetRepresentatives());
}
```

**Test 2:** Check that constructor throws ArgumentException for invalid organization ID.
```csharp
[Theory]
[InlineData("BADID", "Organization ID must start with 'ORG'.")]
[InlineData("", "Organization ID must start with 'ORG'.")]
[InlineData(null, "Organization ID must start with 'ORG'.")]
public void Constructor_WithInvalidId_ShouldThrowArgumentException(string invalidId, string expectedMessage)
{
    // Arrange
    var reps = new List<Representative> { MakeRepresentative("CIT001", "Rep A") };
    var address = MakeAddress();

    // Act & Assert
    var ex = Assert.Throws<ArgumentException>(() =>
        new Organization(invalidId, "Legal Name", "Alt Name", "999999990", address, reps)
    );

    Assert.Contains(expectedMessage, ex.Message);
}
```

**Test 3:** Check that constructor throws ArgumentException when no representatives provided.
```csharp
[Fact]
public void Constructor_WithNoRepresentatives_ShouldThrowArgumentException()
{
    // Arrange
    var address = MakeAddress();

    // Act & Assert
    var ex = Assert.Throws<ArgumentException>(() =>
        new Organization("ORG1234567", "Legal Name", "Alt Name", "999999990", address, new List<Representative>())
    );

    Assert.Contains("Organization must have at least one representative", ex.Message);
}
```

### Application Service Tests (OrganizationServiceTests.cs)

**Test 4:** Check that service creates organization successfully.
```csharp
[Fact]
public async Task RegisterOrganizationAsync_WithValidDTO_ShouldReturnDTO()
{
    // Arrange
    var dto = MakeDTO("ORG1234567");
    var organization = MakeDomain("ORG1234567");
    var errorMessages = new List<string>();

    _mockOrgRepo.Setup(repo => repo.OrganizationExistsAsync(It.IsAny<Identifier>())).ReturnsAsync(false);
    _mockOrgRepo.Setup(repo => repo.AddOrganizationAsync(It.IsAny<Organization>())).ReturnsAsync(organization);

    // Act
    var result = await _service.RegisterOrganizationAsync(dto, errorMessages);

    // Assert
    Assert.NotNull(result);
    Assert.Empty(errorMessages);
    _mockOrgRepo.Verify(repo => repo.AddOrganizationAsync(It.IsAny<Organization>()), Times.Once);
}
```

**Test 5:** Check that service returns error when organization already exists.
```csharp
[Fact]
public async Task RegisterOrganizationAsync_WhenOrganizationExists_ShouldReturnNullAndAddError()
{
    // Arrange
    var dto = MakeDTO("ORG1234567");
    var errorMessages = new List<string>();
    _mockOrgRepo.Setup(repo => repo.OrganizationExistsAsync(It.IsAny<Identifier>())).ReturnsAsync(true);

    // Act
    var result = await _service.RegisterOrganizationAsync(dto, errorMessages);

    // Assert
    Assert.Null(result);
    Assert.NotEmpty(errorMessages);
    _mockOrgRepo.Verify(repo => repo.AddOrganizationAsync(It.IsAny<Organization>()), Times.Never);
}
```

### Controller Tests (OrganizationControllerTests.cs)

**Test 6:** Check that controller returns CreatedAtAction for successful registration.
```csharp
[Fact]
public async Task RegisterOrganization_WithValidDTO_ShouldReturnCreatedAtAction()
{
    // Arrange
    var dto = new OrganizationDTO { Id = "ORG1234567", LegalName = "Test Org" };
    _mockService.Setup(s => s.RegisterOrganizationAsync(It.IsAny<OrganizationDTO>(), It.IsAny<List<string>>()))
        .ReturnsAsync(dto);

    // Act
    var actionResult = await _controller.RegisterOrganization(dto);

    // Assert
    var result = Assert.IsType<CreatedAtActionResult>(actionResult.Result);
    Assert.Equal(nameof(_controller.GetOrganizationById), result.ActionName);
    Assert.Equal(dto.Id, ((OrganizationDTO)result.Value).Id);
}
```

**Test 7:** Check that controller returns BadRequest for validation errors.
```csharp
[Fact]
public async Task RegisterOrganization_WithInvalidDTO_ShouldReturnBadRequest()
{
    // Arrange
    var dto = new OrganizationDTO { Id = "INVALID" };
    var errorMessages = new List<string> { "Invalid organization ID format" };
    _mockService.Setup(s => s.RegisterOrganizationAsync(It.IsAny<OrganizationDTO>(), It.IsAny<List<string>>()))
        .ReturnsAsync((OrganizationDTO)null);

    // Act
    var actionResult = await _controller.RegisterOrganization(dto);

    // Assert
    Assert.IsType<BadRequestObjectResult>(actionResult.Result);
}
```

### System (API Integration) Tests (OrganizationApiIntegrationTests.cs)

**Test 8:** Check complete organization registration flow.
```csharp
[Fact]
public async Task Post_Get_Organization_E2E_Flow()
{
    // --- 1. POST (Register) ---
    var registerDto = new OrganizationDTO
    {
        Id = "ORG1234567",
        LegalName = "Test Shipping Co",
        AlternativeName = "TSC",
        TaxNumber = "999999990",
        Street = "Main Street",
        City = "Porto",
        PostalCode = "4000-000",
        Country = "PT",
        Representatives = new List<RepresentativeDTO>
        {
            new RepresentativeDTO
            {
                CitizenId = "CIT001",
                Name = "John Doe",
                Nationality = "PT",
                Email = "john@test.com",
                Phone = "+351912345678"
            }
        }
    };

    var postResponse = await _client.PostAsJsonAsync("/api/Organization", registerDto);
    Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode);

    // --- 2. GET (Verify Registration) ---
    var createdOrg = await postResponse.Content.ReadFromJsonAsync<OrganizationDTO>();
    var getResponse = await _client.GetAsync($"/api/Organization/{createdOrg.Id}");
    Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);

    var retrievedOrg = await getResponse.Content.ReadFromJsonAsync<OrganizationDTO>();
    Assert.Equal("Test Shipping Co", retrievedOrg.LegalName);
    Assert.Single(retrievedOrg.Representatives);
}
```

## 2. Construction (Implementation)

### Domain Layer (Organization.cs)
Represents the Aggregate Root. Contains all business logic and validation rules.

```csharp
namespace Domain.Model.ShippingAgent;
public class Organization : IOrganization
{
    [Key]
    private Identifier _id;
    public Identifier Id => _id;

    private string _legalName;
    public string LegalName => _legalName;

    private string _alternativeName;
    public string AlternativeName => _alternativeName;

    private TaxNumber _taxNumber;
    public TaxNumber TaxNumber => _taxNumber;

    private Address _address;
    public Address Address => _address;

    private List<Representative> _representatives;
    public IEnumerable<Representative> Representatives => _representatives.AsReadOnly();

    // Private constructor for persistence
    private Organization()
    {
        _representatives = new List<Representative>();
    }

    // Public constructor validates all rules
    public Organization(string idValue, string legalName, string alternativeName, string taxNumberValue,
                        Address address, ICollection<Representative> representatives)
    {
        // Validation logic
        if (!IsValidName(legalName, "Legal Name") || !IsValidName(alternativeName, "Alternative Name"))
        {
            throw new ArgumentException("Invalid Organization name(s).");
        }
        if (string.IsNullOrWhiteSpace(idValue) || !idValue.StartsWith("ORG"))
        {
            throw new ArgumentException("Organization ID must start with 'ORG'.", nameof(idValue));
        }
        if (representatives == null || !representatives.Any())
        {
            throw new ArgumentException("Organization must have at least one representative.", nameof(representatives));
        }

        // Property assignments
        _id = new Identifier(idValue);
        _taxNumber = new TaxNumber(taxNumberValue);
        _legalName = legalName;
        _alternativeName = alternativeName;
        _address = address ?? throw new ArgumentNullException(nameof(address));
        _representatives = new List<Representative>(representatives);
    }

    // Validation methods
    private static bool IsValidName(string name, string fieldName) { ... }

    // Management methods
    public bool AddRepresentative(Representative representative) { ... }
    public bool RemoveRepresentative(CitizenId representativeCitizenId) { ... }
    public bool UpdateAddress(Address newAddress) { ... }
    public bool UpdateNames(string legalName, string alternativeName) { ... }

    // Interface implementation
    public Identifier GetId() => this.Id;
    public string GetLegalName() => this.LegalName;
    public string GetAlternativeName() => this.AlternativeName;
    public TaxNumber GetTaxNumber() => this.TaxNumber;
    public Address GetAddress() => this.Address;
    public IEnumerable<Representative> GetRepresentatives() => this.Representatives;
}
```

### Application Layer (OrganizationService.cs)
Coordinates the application logic, orchestrating calls to the domain and repository.

```csharp
namespace Application.Services.ShippingAgent;
public class OrganizationService : IOrganizationService
{
    private readonly IOrganizationRepository _organizationRepository;
    private readonly IRepresentativeRepository _representativeRepository;

    public OrganizationService(IOrganizationRepository organizationRepository, IRepresentativeRepository representativeRepository)
    {
        _organizationRepository = organizationRepository;
        _representativeRepository = representativeRepository;
    }

    public async Task<OrganizationDTO> RegisterOrganizationAsync(OrganizationDTO dto, List<string> errorMessages)
    {
        // 1. Check if organization already exists
        // 2. Validate organization data
        // 3. Create domain entity with representatives
        // 4. Save to repository
        // 5. Convert to DTO and return
    }

    public async Task<OrganizationDTO> GetOrganizationByTaxNumberAsync(string taxNumber)
    {
        // 1. Find organization by tax number
        // 2. Convert to DTO and return
    }

    public async Task<IEnumerable<OrganizationDTO>> GetAllOrganizationsAsync()
    {
        // 1. Get all organizations
        // 2. Convert to DTOs and return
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

    public async Task<Organization> AddOrganizationAsync(Organization organization)
    {
        // 1. Use Mapper to convert Domain Entity to DataModel
        // 2. Add DataModel to _context
        // 3. SaveChangesAsync
        // 4. Return Domain Entity
    }

    public async Task<bool> OrganizationExistsAsync(Identifier id) { ... }
    public async Task<IEnumerable<Organization>> GetOrganizationsAsync() { ... }
}
```

### Interface Layer (OrganizationController.cs)
API Controller (Endpoint). Handles HTTP requests, calls the Application Service, and returns HTTP responses.

```csharp
namespace WebApi.Controllers.ShippingAgent;

[Route("api/[controller]")]
[ApiController]
public class OrganizationController : ControllerBase
{
    private readonly OrganizationService _organizationService;

    public OrganizationController(OrganizationService organizationService) { ... }

    // POST: api/Organization
    [HttpPost]
    public async Task<ActionResult<OrganizationDTO>> RegisterOrganization(OrganizationDTO organizationDTO)
    {
        // 1. Call service
        // 2. Check result: return CreatedAtAction (201) or BadRequest (400)
    }

    // GET: api/Organization/{id}
    [HttpGet("{id}")]
    public async Task<ActionResult<OrganizationDTO>> GetOrganizationById(string id)
    {
        // 1. Call service
        // 2. Check result: return Ok (200) or NotFound (404)
    }

    // GET: api/Organization
    [HttpGet]
    public async Task<ActionResult<IEnumerable<OrganizationDTO>>> GetAllOrganizations() { ... }
}
```

## 3. Integration and Demo

* New API endpoints are available under /api/Organization.
* CRUD operations are supported: POST (register), GET (all, by ID).
* The implementation follows the Onion Architecture with DDD principles.
* Validation errors from the Domain layer (e.g., invalid ID format, missing representatives) are correctly passed up to the API and returned as BadRequest (400).

## 4. Observations

* The implementation follows DDD principles with a clear separation of concerns (Domain, Application, Infrastructure, Interface).
* Key design patterns used:
    - Repository & Unit of Work: To abstract data access and manage transactions.
    - DTO (Data Transfer Object): To decouple the API layer from the Domain model (OrganizationDTO).
    - Factory: To ensure domain entities (Organization) are always created in a valid state.
    - Mapper: To convert between Domain Entities and Infrastructure Data Models.
    - Aggregate Root: Organization manages its Representatives as part of the aggregate.
* All business logic and validation rules are centralized in the Organization.cs domain entity, ensuring aggregate consistency.
* The Organization aggregate ensures that every organization has at least one representative and maintains referential integrity.
