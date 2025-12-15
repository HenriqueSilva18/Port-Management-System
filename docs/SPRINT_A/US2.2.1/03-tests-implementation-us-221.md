# US221 - Manage Vessel Types

## 1. Tests

### Domain Tests (VesselTypeDomainTests.cs)

**Test 1:** Check that constructor creates instance with valid parameters.
```csharp
[Fact]
public void Constructor_WithValidParameters_ShouldCreateInstance()
{
    string name = "Container Ship";
    string description = "Standard container vessel";
    int capacity = 5000;
    int maxRows = 20;
    int maxBays = 15;
    int maxTier = 10;

    // Act
    var vesselType = new VesselType(name, description, capacity, maxRows, maxBays, maxTier);

    // Assert
    Assert.NotNull(vesselType);
    Assert.Equal(name, vesselType.Name);
}
```

**Test 2:** Check that constructor throws ArgumentException for invalid (null/empty) name.
```csharp
[Theory]
[InlineData(null)]
[InlineData("")]
[InlineData("   ")] // Test whitespace
public void Constructor_WithInvalidName_ShouldThrowArgumentException(string invalidName)
{
    // Act & Assert
    var ex = Assert.Throws<ArgumentException>(() => 
        new VesselType(invalidName, "Valid Desc", 100, 10, 10, 10)
    );
    
    Assert.Contains("Name must not be null, empty, or just whitespace", ex.Message);
}

```
**Test 3:** Check that constructor throws ArgumentException for invalid (null/empty) name.
```csharp
[Fact]
public void UpdateDetails_WithInvalidCapacity_ShouldReturnFalseAndNotUpdate()
{
    string originalDescription = "Original Desc";
    int originalCapacity = 100;
    var vesselType = new VesselType("Test", originalDescription, originalCapacity, 10, 10, 10);

    // Act
    bool result = vesselType.UpdateDetails("New Desc", -50, 15, 15, 15);

    // Assert
    Assert.False(result);
    Assert.Equal(originalDescription, vesselType.Description); // Check it wasn't changed
}
```

### Application Service Tests (VesselTypeServiceTests.cs)

**Test 4:** Check that constructor throws ArgumentException for invalid (null/empty) name.
```csharp
[Fact]
public async Task CreateVesselTypeAsync_WithValidDTO_ShouldReturnDTO()
{
    // Arrange
    var dto = new VesselTypeDTO { Name = "Bulk Carrier", ... };
    var vesselType = new VesselType(dto.Name, ...);
    var errorMessages = new List<string>();

    _mockVesselTypeRepo.Setup(repo => repo.VesselTypeExistsAsync(dto.Name)).ReturnsAsync(false);
    _mockVesselTypeFactory.Setup(f => f.NewVesselType(...)).Returns(vesselType);

    // Act
    var result = await _service.CreateVesselTypeAsync(dto, errorMessages);

    // Assert
    Assert.NotNull(result);
    Assert.Empty(errorMessages);
    _mockVesselTypeRepo.Verify(repo => repo.Add(It.IsAny<VesselType>()), Times.Once);
    _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Once);
}
```

**Test 5:** Check that constructor throws ArgumentException for invalid (null/empty) name.
```csharp
[Fact]
public async Task CreateVesselTypeAsync_WhenNameAlreadyExists_ShouldReturnNullAndAddError()
{
    // Arrange
    var dto = new VesselTypeDTO { Name = "Existing Ship" };
    var errorMessages = new List<string>();
    _mockVesselTypeRepo.Setup(repo => repo.VesselTypeExistsAsync(dto.Name)).ReturnsAsync(true);

    // Act
    var result = await _service.CreateVesselTypeAsync(dto, errorMessages);

    // Assert
    Assert.Null(result);
    Assert.NotEmpty(errorMessages);
    _mockVesselTypeRepo.Verify(repo => repo.Add(It.IsAny<VesselType>()), Times.Never);
}
```

### Controller Tests (VesselTypeControllerTests.cs)

**Test 6:** Check that constructor throws ArgumentException for invalid (null/empty) name.
```csharp
[Fact]
public async Task CreateVesselType_WithValidDTO_ShouldReturnCreatedAtAction()
{
    // Arrange
    var dto = new VesselTypeDTO { Name = "Tanker" };
    _mockService.Setup(s => s.CreateVesselTypeAsync(It.IsAny<VesselTypeDTO>(), It.IsAny<List<string>>()))
        .ReturnsAsync(dto);

    // Act
    var actionResult = await _controller.CreateVesselType(dto);

    // Assert
    var result = Assert.IsType<CreatedAtActionResult>(actionResult.Result);
    Assert.Equal(nameof(_controller.GetVesselTypeByName), result.ActionName);
    Assert.Equal(dto.Name, ((VesselTypeDTO)result.Value).Name);
}
```

**Test 7:** Check that constructor throws ArgumentException for invalid (null/empty) name.
```csharp
[Fact]
public async Task GetVesselTypeByName_WhenNotFound_ShouldReturnNotFound()
{
    // Arrange
    string name = "NonExistent";
    _mockService.Setup(s => s.GetByNameAsync(name)).ReturnsAsync((VesselTypeDTO)null);

    // Act
    var actionResult = await _controller.GetVesselTypeByName(name);

    // Assert
    Assert.IsType<NotFoundResult>(actionResult.Result);
}
```

### System (API Integration) Tests (VesselTypeApiIntegrationTests.cs)

**Test 8:** Check that constructor throws ArgumentException for invalid (null/empty) name.
```csharp
[Fact]
public async Task Post_Get_Put_VesselType_E2E_Flow()
{
    // --- 1. POST (Create) ---
    var createDto = new VesselTypeDTO { Name = "IntegrationTestShip", ... };
    var postResponse = await _client.PostAsJsonAsync("/api/VesselType", createDto);
    Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode);

    // --- 2. GET (Verify Creation) ---
    var createdVessel = await postResponse.Content.ReadFromJsonAsync<VesselTypeDTO>();
    var getResponse = await _client.GetAsync($"/api/VesselType/{createdVessel.Name}");
    Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);

    // --- 3. PUT (Update) ---
    var updateDto = new UpdateVesselTypeDTO { Description = "Updated Description", ... };
    var putResponse = await _client.PutAsJsonAsync($"/api/VesselType/{createdVessel.Name}", updateDto);
    Assert.Equal(HttpStatusCode.OK, putResponse.StatusCode);
    var updatedVessel = await putResponse.Content.ReadFromJsonAsync<VesselTypeDTO>();
    Assert.Equal("Updated Description", updatedVessel.Description);
}
```

## 2. Construction (Implementation)

### Domain Layer (VesselType.cs)
Represents the Aggregate Root. Contains all business logic and validation rules.

```csharp
namespace Domain.Model.Vessel;
public class VesselType : IVesselType
{
    [Key]
    public string Name { get; private set; }
    public string Description { get; private set; }
    public int Capacity { get; private set; }
    public int MaxRows { get; private set; }
    public int MaxBays { get; private set; }
    public int MaxTier { get; private set; }
    
    // Private constructor for persistence
    private VesselType() {}

    // Public constructor validates all rules
    public VesselType(string name, string description, int capacity, int maxRows, int maxBays, int maxTier) 
    {
        // ... validation logic ...
        this.Name = name;
        // ... other assignments ...
    }
    
    // Method to update properties, includes validation
    public bool UpdateDetails(string description, int capacity, int maxRows, int maxBays, int maxTier)
    {
        // ... validation logic ...
        // ... property assignments ...
        return true;
    }

    // Validation methods
    private bool IsValidName(string name) { ... }
    private bool IsValidUpdateParameters(...) { ... }

    // ... Interface Getters ...
}
```

### Application Layer (VesselTypeService.cs)
Coordinates the application logic, orchestrating calls to the domain and repository.

```csharp
namespace Application.Services.Vessel;
public class VesselTypeService : IVesselTypeService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IVesselTypeFactory _vesselTypeFactory;
    
    public VesselTypeService(IUnitOfWork unitOfWork, IVesselTypeFactory vesselTypeFactory) { ... }

    public async Task<VesselTypeDTO> CreateVesselTypeAsync(VesselTypeDTO dto, List<string> errorMessages)
    {
        // 1. Check if exists
        // 2. Use Factory to create Domain entity (applies validation)
        // 3. Add to Repository and Save
        // 4. Convert to DTO and return
    }

    public async Task<VesselTypeDTO> UpdateVesselTypeAsync(string name, UpdateVesselTypeDTO dto, List<string> errorMessages)
    {
        // 1. Find domain entity
        // 2. Call domain entity's UpdateDetails method (applies validation)
        // 3. Update in Repository and Save
        // 4. Convert to DTO and return
    }

    public async Task<IEnumerable<VesselTypeDTO>> GetAllAsync() { ... }
    public async Task<VesselTypeDTO?> GetByNameAsync(string name) { ... }
    public async Task<IEnumerable<VesselTypeDTO>> SearchAsync(string? nameFilter, string? descriptionFilter) { ... }
}
```

### Infrastructure Layer (VesselTypeRepository.cs)
Implements the repository interface. Handles data mapping between the Domain Entity (VesselType) and the Data Model (VesselTypeDataModel).

```csharp
namespace DataModel.Repository.Vessel;
public class VesselTypeRepository : GenericRepository<VesselType>, IVesselTypeRepository
{
    private readonly VesselTypeMapper _vesselTypeMapper;
    private readonly IVesselTypeFactory _vesselTypeFactory;
    
    public VesselTypeRepository(PiraeusPortContext context, IVesselTypeFactory factory) : base(context!) { ... }

    public async Task<VesselType?> GetByNameAsync(string name)
    {
        // 1. Get DataModel from _context (e.g., EF)
        // 2. Use Mapper to convert DataModel to Domain Entity
        // 3. Return Domain Entity
    }

    public async Task<VesselType> Add(VesselType vesselType)
    {
        // 1. Use Mapper to convert Domain Entity to DataModel
        // 2. Add DataModel to _context
        // 3. SaveChangesAsync
        // 4. Return Domain Entity
    }
    
    public async Task<VesselType> Update(VesselType vesselType, List<string> errorMessages)
    {
        // 1. Find existing DataModel in _context
        // 2. Use Mapper to update the tracked DataModel fields from the Domain Entity
        // 3. SaveChangesAsync
        // 4. Return Domain Entity
    }

    public async Task<bool> VesselTypeExistsAsync(string name) { ... }
    public async Task<IEnumerable<VesselType>> GetAllAsync() { ... }
    public async Task<IEnumerable<VesselType>> SearchAsync(string? nameFilter, string? descriptionFilter) { ... }
}
```

### Interface Layer (VesselTypeController.cs)
API Controller (Endpoint). Handles HTTP requests, calls the Application Service, and returns HTTP responses.

```csharp
namespace WebApi.Controllers.Vessel;

[Route("api/[controller]")]
[ApiController]
public class VesselTypeController : ControllerBase
{   
    private readonly IVesselTypeService _vesselTypeService;
    
    public VesselTypeController(IVesselTypeService vesselTypeService) { ... }

    // POST: api/VesselType
    [HttpPost]
    public async Task<ActionResult<VesselTypeDTO>> CreateVesselType(VesselTypeDTO vesselTypeDTO)
    {
        // 1. Call service
        // 2. Check result: return CreatedAtAction (201) or BadRequest (400)
    }

    // PUT: api/VesselType/{name}
    [HttpPut("{name}")]
    public async Task<ActionResult<VesselTypeDTO>> UpdateVesselType(string name, [FromBody] UpdateVesselTypeDTO updateDTO)
    {
        // 1. Call service
        // 2. Check result: return Ok (200) or BadRequest (400)
    }
    
    // GET: api/VesselType/{name}
    [HttpGet("{name}")]
    public async Task<ActionResult<VesselTypeDTO>> GetVesselTypeByName(string name)
    {
        // 1. Call service
        // 2. Check result: return Ok (200) or NotFound (404)
    }

    // GET: api/VesselType
    [HttpGet]
    public async Task<ActionResult<IEnumerable<VesselTypeDTO>>> GetAllVesselTypes() { ... }

    // GET: api/VesselType/search
    [HttpGet("search")]
    public async Task<ActionResult<IEnumerable<VesselTypeDTO>>> SearchVesselTypes(...) { ... }
}
```

## 3. Integration and Demo

* New API endpoints are available under /api/VesselType.
* CRUD operations are supported: POST, PUT, and GET (all, by name, and search).
* The implementation follows the Onion Architecture.
* Validation errors from the Domain layer (e.g., duplicate name, invalid capacity) are correctly passed up to the API and returned as BadRequest (400).

## 4. Observations

* The implementation follows DDD principles with a clear separation of concerns (Domain, Application, Infrastructure, Interface).
* Key design patterns used:
    - Repository & Unit of Work: To abstract data access and manage transactions.
    - DTO (Data Transfer Object): To decouple the API layer from the Domain model (VesselTypeDTO, UpdateVesselTypeDTO).
    - Factory: To ensure domain entities (VesselType) are always created in a valid state.
    - Mapper: To convert between Domain Entities and Infrastructure Data Models.
* All business logic and validation rules are centralized in the VesselType.cs domain entity, ensuring aggregate consistency.
