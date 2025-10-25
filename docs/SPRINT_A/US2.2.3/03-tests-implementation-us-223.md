# US223 - Manage Dock

## 1. Tests

### Domain Tests (DockDomainTests.cs)

**Test 1:** Check that constructor creates instance with valid parameters.
```csharp
[Fact]
public void Constructor_WithValidParameters_ShouldCreateInstance()
{
    // Arrange
    var id = new Identifier("DCK1234567");
    var location = new Location("Porto");
    string name = "Main Dock";
    double length = 100.5;
    double depth = 15.2;
    double maxDraft = 14.1;
    var allowedVesselTypes = new List<IVesselType> { CreateMockVesselType() };

    // Act
    var dock = new Domain.Model.Dock.Dock(id, location, name, length, depth, maxDraft, allowedVesselTypes);

    // Assert
    Assert.NotNull(dock);
    Assert.Equal(id, dock.Id);
    Assert.Equal(location, dock.Location);
    Assert.Equal(name, dock.Name);
    Assert.Equal(length, dock.Length);
    Assert.Equal(allowedVesselTypes, dock.AllowedVesselTypes);
}
```

**Test 2:** Check that constructor throws ArgumentException for invalid ID prefix.
```csharp
[Fact]
public void Constructor_WithInvalidIdPrefix_ShouldThrowArgumentException()
{
    // Arrange
    var invalidPrefixId = new Identifier("INV1234567");
    var location = new Location("Porto");
    var types = new List<IVesselType> { CreateMockVesselType() };

    // Act & Assert
    var ex = Assert.Throws<ArgumentException>(() =>
        new Domain.Model.Dock.Dock(invalidPrefixId, location, "Valid Name", 100, 10, 10, types)
    );

    Assert.Contains("Dock ID is invalid. It must start with the prefix 'DCK'.", ex.Message);
}
```

**Test 3:** Check that constructor throws ArgumentException for invalid dimensions.
```csharp
[Theory]
[InlineData(0, 10, 10)]
[InlineData(100, -5, 10)]
[InlineData(100, 10, 0)]
public void Constructor_WithInvalidDimensions_ShouldThrowArgumentException(double length, double depth, double maxDraft)
{
    // Arrange
    var id = new Identifier("DCK1234567");
    var location = new Location("Porto");
    var types = new List<IVesselType> { CreateMockVesselType() };

    // Act & Assert
    var ex = Assert.Throws<ArgumentException>(() =>
        new Domain.Model.Dock.Dock(id, location, "Valid Name", length, depth, maxDraft, types)
    );
    Assert.Contains("Invalid arguments passed to the Dock constructor", ex.Message);
}
```

### Application Service Tests (DockServiceTests.cs)

**Test 4:** Check that CreateDockAsync returns DTO with valid data.
```csharp
[Fact]
public async Task CreateDockAsync_WithValidData_ShouldReturnDTO()
{
    // Arrange
    var inputDto = new DockInputDTO
    {
        Name = "New Dock",
        Location = "Lisboa",
        Length = 100, Depth = 10, MaxDraft = 9,
        AllowedVesselTypeNames = new List<string> { "ContainerShip" }
    };
    var errorMessages = new List<string>();

    var realDock = new Domain.Model.Dock.Dock(
        new Identifier("DCK0000002"),
        new Location(inputDto.Location),
        inputDto.Name,
        inputDto.Length,
        inputDto.Depth,
        inputDto.MaxDraft,
        new List<IVesselType> { _realVesselType }
    );

    _mockDockRepo.Setup(repo => repo.GetLastDockIdValueAsync()).ReturnsAsync("DCK0000001");
    _mockVesselTypeRepo.Setup(repo => repo.GetByNameAsync("ContainerShip")).ReturnsAsync(_realVesselType);
    _mockDockFactory.Setup(f => f.NewDock(...)).Returns(realDock);

    // Act
    var resultDto = await _service.CreateDockAsync(inputDto, errorMessages);

    // Assert
    Assert.NotNull(resultDto);
    Assert.Empty(errorMessages);
    Assert.Equal("DCK0000002", resultDto.Id);
    Assert.Equal("New Dock", resultDto.Name);
    _mockDockRepo.Verify(repo => repo.Add(realDock), Times.Once);
    _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Once);
}
```

**Test 5:** Check that CreateDockAsync returns null when vessel type not found.
```csharp
[Fact]
public async Task CreateDockAsync_WithInvalidVesselTypeName_ShouldReturnNullAndAddError()
{
    // Arrange
    var inputDto = new DockInputDTO
    {
        Name = "New Dock",
        AllowedVesselTypeNames = new List<string> { "GhostShip" }
    };
    var errorMessages = new List<string>();

    _mockVesselTypeRepo.Setup(repo => repo.GetByNameAsync("GhostShip")).ReturnsAsync((VesselType?)null);

    // Act
    var resultDto = await _service.CreateDockAsync(inputDto, errorMessages);

    // Assert
    Assert.Null(resultDto);
    Assert.NotEmpty(errorMessages);
    Assert.Contains("VesselType with name 'GhostShip' not found.", errorMessages.First());
    _mockDockRepo.Verify(repo => repo.Add(It.IsAny<Domain.Model.Dock.Dock>()), Times.Never);
}
```

### Controller Tests (DockControllerTests.cs)

**Test 6:** Check that PostDock returns CreatedAtAction with valid DTO.
```csharp
[Fact]
public async Task PostDock_WithValidDTO_ShouldReturnCreatedAtAction()
{
    // Arrange
    var inputDto = new DockInputDTO { Name = "Test Dock" };
    var resultDto = new DockDTO { Id = "DCK0000001", Name = "Test Dock" };

    _mockService.Setup(s => s.CreateDockAsync(
        It.IsAny<DockInputDTO>(),
        It.IsAny<List<string>>())
    ).ReturnsAsync(resultDto);

    // Act
    var actionResult = await _controller.PostDock(inputDto);

    // Assert
    var result = Assert.IsType<CreatedAtActionResult>(actionResult.Result);
    Assert.Equal(nameof(_controller.GetDockById), result.ActionName);
    Assert.Equal(resultDto.Id, ((DockDTO?)result.Value)?.Id);
}
```

**Test 7:** Check that GetDockById returns NotFound when dock not found.
```csharp
[Fact]
public async Task GetDockById_WhenNotFound_ShouldReturnNotFound()
{
    // Arrange
    string id = "DCK9999999";
    _mockService.Setup(s => s.GetByIdAsync(id)).ReturnsAsync((DockDTO?)null);

    // Act
    var actionResult = await _controller.GetDockById(id);

    // Assert
    var result = Assert.IsType<NotFoundObjectResult>(actionResult.Result);
    Assert.Contains(id, result.Value.ToString());
}
```

### System (API Integration) Tests (DockApiIntegrationTests.cs)

**Test 8:** Check complete E2E flow: POST -> GET -> PUT.
```csharp
[Fact]
public async Task Post_Get_Put_Dock_E2E_Flow()
{
    // --- 1. POST (Create) ---
    var createDto = new DockInputDTO
    {
        Name = "E2E Dock",
        Location = "Test Location",
        Length = 150,
        Depth = 20,
        MaxDraft = 18,
        AllowedVesselTypeNames = new List<string> { "ContainerShip" }
    };

    var postResponse = await _client.PostAsJsonAsync("/api/Dock", createDto);
    Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode);
    var createdDock = await postResponse.Content.ReadFromJsonAsync<DockDTO>();
    Assert.NotNull(createdDock);
    Assert.Equal("E2E Dock", createdDock.Name);
    Assert.StartsWith("DCK", createdDock.Id);

    // --- 2. GET (Verify Creation) ---
    var getResponse = await _client.GetAsync($"/api/Dock/{createdDock.Id}");
    Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
    var fetchedDock = await getResponse.Content.ReadFromJsonAsync<DockDTO>();
    Assert.NotNull(fetchedDock);
    Assert.Equal("Test Location", fetchedDock.Location);

    // --- 3. PUT (Update) ---
    var updateDto = new DockInputDTO
    {
        Name = "E2E Dock Updated",
        Location = "Updated Location",
        Length = 160,
        Depth = 20,
        MaxDraft = 18,
        AllowedVesselTypeNames = new List<string> { "BulkCarrier" }
    };

    var putResponse = await _client.PutAsJsonAsync($"/api/Dock/{createdDock.Id}", updateDto);
    Assert.Equal(HttpStatusCode.OK, putResponse.StatusCode);
    var updatedDock = await putResponse.Content.ReadFromJsonAsync<DockDTO>();
    Assert.NotNull(updatedDock);
    Assert.Equal("E2E Dock Updated", updatedDock.Name);
    Assert.Equal(160, updatedDock.Length);
}
```

## 2. Construction (Implementation)

### Domain Layer (Dock.cs)
Represents the Aggregate Root. Contains all business logic and validation rules.

```csharp
namespace Domain.Model.Dock;
public class Dock : IDock
{
    [Key]
    public Identifier Id { get; private set; }
    public Location Location { get; private set; }
    public string Name { get; private set; }
    public double Length { get; private set; }
    public double Depth { get; private set; }
    public double MaxDraft { get; private set; }
    public ICollection<IVesselType> AllowedVesselTypes { get; private set; }
    
    // Private constructor for persistence
    private Dock() {}

    // Public constructor validates all rules
    public Dock(Identifier id, Location location, string name, double length, double depth, double maxDraft, ICollection<IVesselType> allowedVesselTypes) 
    {
        // Validate ID prefix (Business Rule)
        if (string.IsNullOrWhiteSpace(id.Value) || !id.Value.StartsWith("DCK"))
        {
            throw new ArgumentException("Dock ID is invalid. It must start with the prefix 'DCK'.");
        }
        
        // Validate other parameters
        if (!IsValidParameters(name, length, depth, maxDraft, allowedVesselTypes))
        {
            throw new ArgumentException("Invalid arguments passed to the Dock constructor.");
        }

        this.Id = id;
        this.Location = location;
        this.Name = name;
        this.Length = length;
        this.Depth = depth;
        this.MaxDraft = maxDraft;
        this.AllowedVesselTypes = allowedVesselTypes;
    }
    
    // Methods to update properties, includes validation
    public bool UpdateLocation(Location newLocation) { ... }
    public bool UpdateName(string name) { ... }
    public bool UpdateDimensions(double length, double depth, double maxDraft) { ... }
    public bool AddVesselType(IVesselType vesselType) { ... }
    public bool RemoveVesselType(IVesselType vesselType) { ... }

    // Validation methods
    private bool IsValidParameters(string name, double length, double depth, double maxDraft, ICollection<IVesselType> vesselTypes) { ... }

    // Interface Getters
    public Identifier GetId() { return this.Id; }
    public Location GetLocation() { return this.Location; }
    public string GetName() { return this.Name; }
    public double GetLength() { return this.Length; }
    public double GetDepth() { return this.Depth; }
    public double GetMaxDraft() { return this.MaxDraft; }
    public IEnumerable<IVesselType> GetAllowedVesselTypes() { return this.AllowedVesselTypes.AsEnumerable(); }
}
```

### Application Layer (DockService.cs)
Coordinates the application logic, orchestrating calls to the domain and repository.

```csharp
namespace Application.Services.Dock;
public class DockService : IDockService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IDockFactory _dockFactory;
    
    public DockService(IUnitOfWork unitOfWork, IDockFactory dockFactory) { ... }

    public async Task<DockDTO> CreateDockAsync(DockInputDTO inputDto, List<string> errorMessages)
    {
        // 1. Generate the next sequential ID
        string lastId = await _unitOfWork.DockRepository.GetLastDockIdValueAsync();
        string newIdValue = IdentifierUtils.GenerateNextId(DOCK_PREFIX, lastId, DOCK_DEFAULT_ID);

        // 2. Convert DTO's list of strings to vessel types
        ICollection<IVesselType> allowedVesselTypes = 
            await LoadVesselTypesFromNames(inputDto.AllowedVesselTypeNames, errorMessages);
        
        if (errorMessages.Any()) return null;

        // 3. Use the Factory to create Domain entity (applies validation)
        Dock dock = _dockFactory.NewDock(newIdValue, inputDto.Location, inputDto.Name, 
            inputDto.Length, inputDto.Depth, inputDto.MaxDraft, allowedVesselTypes);

        // 4. Add to Repository and Save
        await _unitOfWork.DockRepository.Add(dock);
        await _unitOfWork.CompleteAsync();

        // 5. Convert to DTO and return
        return DockDTO.ToDTO(dock);
    }

    public async Task<DockDTO> UpdateDockAsync(string idValue, DockInputDTO inputDto, List<string> errorMessages)
    {
        // 1. Fetch the existing domain entity
        Dock dock = await _unitOfWork.DockRepository.GetByIdAsync(new Identifier(idValue));
        if (dock == null)
        {
            errorMessages.Add($"Dock with ID '{idValue}' not found.");
            return null;
        }

        // 2. Update simple properties using entity methods
        dock.UpdateName(inputDto.Name);
        dock.UpdateLocation(new Location(inputDto.Location));
        dock.UpdateDimensions(inputDto.Length, inputDto.Depth, inputDto.MaxDraft);

        // 3. Synchronize the collection (M-M relationship)
        bool syncOk = await SynchronizeVesselTypes(dock, inputDto.AllowedVesselTypeNames, errorMessages);
        if (!syncOk) return null;

        // 4. Tell the repository to update and save
        await _unitOfWork.DockRepository.Update(dock, errorMessages);
        await _unitOfWork.CompleteAsync();

        // 5. Return the updated DTO
        return DockDTO.ToDTO(dock);
    }

    public async Task<IEnumerable<DockDTO>> GetAllAsync() { ... }
    public async Task<DockDTO> GetByIdAsync(string idValue) { ... }
    public async Task<IEnumerable<DockDTO>> SearchAsync(string? nameFilter, string? locationFilter, string? vesselTypeName) { ... }
    
    // Private helper methods
    private async Task<ICollection<IVesselType>> LoadVesselTypesFromNames(ICollection<string> typeNames, List<string> errorMessages) { ... }
    private async Task<bool> SynchronizeVesselTypes(Dock dock, ICollection<string> desiredTypeNames, List<string> errorMessages) { ... }
}
```

### Infrastructure Layer (DockRepository.cs)
Implements the repository interface. Handles data mapping between the Domain Entity (Dock) and the Data Model (DockDataModel).

```csharp
namespace DataModel.Repository.Dock;
public class DockRepository : GenericRepository<Dock>, IDockRepository
{
    private readonly DockMapper _dockMapper;
    private readonly VesselTypeMapper _vesselTypeMapper;
    
    public DockRepository(PiraeusPortContext context, IDockFactory dockFactory, IVesselTypeFactory vesselTypeFactory) : base(context!) { ... }

    public async Task<Dock?> GetByIdAsync(Identifier id)
    {
        // 1. Get DockDataModel from _context (e.g., EF)
        DockDataModel? dockDM = await _context.Set<DockDataModel>()
                .Include(d => d.AllowedVesselTypes)
                .FirstOrDefaultAsync(d => d.Id == id.Value);
        
        if (dockDM == null) return null;

        // 2. Use Mapper to convert DataModel to Domain Entity
        Dock dock = _dockMapper.ToDomain(dockDM);
        return dock;
    }

    public async Task<Dock> Add(Dock dock)
    {
        // 1. Use Mapper to convert Domain Entity to DataModel
        DockDataModel dockDataModel = new DockDataModel(dock);
        await SynchronizeAllowedVesselTypes(dockDataModel, dock);
        
        // 2. Add DataModel to _context
        EntityEntry<DockDataModel> entityEntry = _context.Set<DockDataModel>().Add(dockDataModel);
        
        return dock;
    }
    
    public async Task<Dock> Update(Dock dock, List<string> errorMessages)
    {
        // 1. Find existing DataModel in _context
        var dataModel = await _context.Set<DockDataModel>()
            .Include(d => d.AllowedVesselTypes)
            .FirstOrDefaultAsync(d => d.Id == dock.Id.Value);

        if (dataModel == null)
        {
            errorMessages.Add("Dock not found.");
            return null;
        }

        // 2. Update the tracked DataModel fields from the Domain Entity
        dataModel.Name = dock.Name;
        dataModel.Location = dock.Location.Value;
        dataModel.Length = dock.Length;
        dataModel.Depth = dock.Depth;
        dataModel.MaxDraft = dock.MaxDraft;

        await SynchronizeAllowedVesselTypes(dataModel, dock);

        // 3. Mark as modified and save
        _context.Entry(dataModel).State = EntityState.Modified;
        
        return dock;
    }

    public async Task<IEnumerable<Dock>> GetAllAsync() { ... }
    public async Task<string> GetLastDockIdValueAsync() { ... }
    public async Task<bool> DockExistsAsync(Identifier id) { ... }
    public async Task<IEnumerable<Dock>> SearchAsync(string? nameFilter, string? locationFilter, string? vesselTypeName) { ... }
    
    // Helper to synchronize the M-M relationship
    private async Task SynchronizeAllowedVesselTypes(DockDataModel dockDataModel, Dock dockDomain) { ... }
}
```

### Interface Layer (DockController.cs)
API Controller (Endpoint). Handles HTTP requests, calls the Application Service, and returns HTTP responses.

```csharp
namespace WebApi.Controllers.Dock;

[Route("api/[controller]")]
[ApiController]
public class DockController : ControllerBase
{   
    private readonly IDockService _dockService;
    private readonly List<string> _errorMessages = new List<string>();
    
    public DockController(IDockService dockService) { ... }

    // POST: api/Dock
    [HttpPost]
    public async Task<ActionResult<DockDTO>> PostDock(DockInputDTO inputDto)
    {
        // 1. Call service
        DockDTO resultDto = await _dockService.CreateDockAsync(inputDto, _errorMessages);

        if (resultDto == null)
        {
            return BadRequest(_errorMessages);
        }
        
        // 2. Return CreatedAtAction (201)
        return CreatedAtAction(nameof(GetDockById), new { id = resultDto.Id }, resultDto);
    }

    // PUT: api/Dock/{id}
    [HttpPut("{id}")]
    public async Task<IActionResult> PutDock(string id, DockInputDTO inputDto)
    {
        // 1. Call service
        DockDTO resultDTO = await _dockService.UpdateDockAsync(id, inputDto, _errorMessages);

        if (resultDTO == null)
        {
            return BadRequest(_errorMessages);
        }
        
        // 2. Return Ok (200)
        return Ok(resultDTO);
    }
    
    // GET: api/Dock/{id}
    [HttpGet("{id}")]
    public async Task<ActionResult<DockDTO>> GetDockById(string id)
    {
        // 1. Call service
        var dto = await _dockService.GetByIdAsync(id);

        if (dto == null)
        {
            return NotFound($"Dock with ID '{id}' not found."); 
        }

        // 2. Return Ok (200)
        return Ok(dto);
    }

    // GET: api/Dock
    [HttpGet]
    public async Task<ActionResult<IEnumerable<DockDTO>>> GetDocks() { ... }

    // GET: api/Dock/search
    [HttpGet("search")]
    public async Task<ActionResult<IEnumerable<DockDTO>>> SearchDocks(...) { ... }
}
```

## 3. Integration and Demo

* New API endpoints are available under /api/Dock.
* CRUD operations are supported: POST, PUT, and GET (all, by ID, and search).
* The implementation follows the Onion Architecture.
* Validation errors from the Domain layer (e.g., invalid ID prefix, invalid dimensions, vessel type not found) are correctly passed up to the API and returned as BadRequest (400).
* Dock ID generation follows the pattern "DCK" + sequential number (e.g., DCK0000001, DCK0000002).

## 4. Observations

* The implementation follows DDD principles with a clear separation of concerns (Domain, Application, Infrastructure, Interface).
* Key design patterns used:
    - Repository & Unit of Work: To abstract data access and manage transactions.
    - DTO (Data Transfer Object): To decouple the API layer from the Domain model (DockDTO, DockInputDTO).
    - Factory: To ensure domain entities (Dock) are always created in a valid state.
    - Mapper: To convert between Domain Entities and Infrastructure Data Models.
* All business logic and validation rules are centralized in the Dock.cs domain entity, ensuring aggregate consistency.
* The Dock entity enforces the business rule that docks must have at least one allowed vessel type.
* Dock IDs must follow the "DCK" prefix pattern for proper identification.
* The many-to-many relationship between Dock and VesselType is properly managed through synchronization methods.
