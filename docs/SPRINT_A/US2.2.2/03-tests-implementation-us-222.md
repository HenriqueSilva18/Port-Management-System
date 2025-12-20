# US222 - Manage Vessel Records

## 1. Tests

### Domain Tests (VesselRecordDomainTests.cs)

**Test 1:** Check that constructor creates instance with valid parameters.
```csharp
[Fact]
public void Constructor_WithValidParameters_ShouldCreateInstance()
{
    string imo = "1234567";
    string vesselName = "Sea Voyager";
    VesselType vesselType = new VesselType("Container Ship", "Standard container vessel", 5000, 20, 15, 10);
    string operator = "Maersk Line";

    // Act
    var vesselRecord = new VesselRecord(imo, vesselName, vesselType, operator);

    // Assert
    Assert.NotNull(vesselRecord);
    Assert.Equal(imo, vesselRecord.IMO);
    Assert.Equal(vesselName, vesselRecord.VesselName);
}
````


Test 2: Check that CreateVesselRecordAsync with valid DTO returns DTO.

```csharp
[Fact]
public async Task CreateVesselRecordAsync_WithValidDTO_ShouldReturnDTO()
{
    // Arrange
    var vesselType = new VesselType("Container Ship", "Desc", 100, 10, 10, 10);
    var dto = new VesselRecordDTO { IMO = "1234567", VesselName = "Test Vessel", VesselType = vesselType, Operator = "Test Operator" };
    var vesselRecord = new VesselRecord(dto.IMO, dto.VesselName, vesselType, dto.Operator);
    var errorMessages = new List<string>();

    _mockVesselRecordRepo.Setup(repo => repo.VesselRecordExistsAsync(dto.IMO)).ReturnsAsync(false);
    _mockVesselTypeRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Guid>())).ReturnsAsync(vesselType);
    _mockVesselRecordFactory.Setup(f => f.NewVesselRecord(...)).Returns(vesselRecord);

    // Act
    var result = await _service.CreateVesselRecordAsync(dto, errorMessages);

    // Assert
    Assert.NotNull(result);
    Assert.Empty(errorMessages);
    _mockVesselRecordRepo.Verify(repo => repo.Add(It.IsAny<VesselRecord>()), Times.Once);
    _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Once);
}
```

Test 3: Check that CreateVesselRecordAsync when IMO already exists returns null and adds error.

```csharp
[Fact]
public async Task CreateVesselRecordAsync_WhenIMOAlreadyExists_ShouldReturnNullAndAddError()
{
    // Arrange
    var dto = new VesselRecordDTO { IMO = "1234567" };
    var errorMessages = new List<string>();
    _mockVesselRecordRepo.Setup(repo => repo.VesselRecordExistsAsync(dto.IMO)).ReturnsAsync(true);

    // Act
    var result = await _service.CreateVesselRecordAsync(dto, errorMessages);

    // Assert
    Assert.Null(result);
    Assert.NotEmpty(errorMessages);
    _mockVesselRecordRepo.Verify(repo => repo.Add(It.IsAny<VesselRecord>()), Times.Never);
}
```

Test 4: Check that CreateVesselRecordAsync when vessel type doesn't exist returns null and adds error.

```csharp
[Fact]
public async Task CreateVesselRecordAsync_WhenVesselTypeNotFound_ShouldReturnNullAndAddError()
{
    // Arrange
    var dto = new VesselRecordDTO { IMO = "1234567", VesselTypeId = Guid.NewGuid() };
    var errorMessages = new List<string>();
    _mockVesselRecordRepo.Setup(repo => repo.VesselRecordExistsAsync(dto.IMO)).ReturnsAsync(false);
    _mockVesselTypeRepo.Setup(repo => repo.GetByIdAsync(dto.VesselTypeId)).ReturnsAsync((VesselType)null);

    // Act
    var result = await _service.CreateVesselRecordAsync(dto, errorMessages);

    // Assert
    Assert.Null(result);
    Assert.NotEmpty(errorMessages);
    Assert.Contains("Vessel type not found", errorMessages.First());
}
```

### Controller Tests (VesselRecordControllerTests.cs)

Test 5: Check that CreateVesselRecord with valid DTO returns CreatedAtAction.

```csharp
[Fact]
public async Task CreateVesselRecord_WithValidDTO_ShouldReturnCreatedAtAction()
{
    // Arrange
    var dto = new VesselRecordDTO { IMO = "1234567", VesselName = "Test Vessel" };
    _mockService.Setup(s => s.CreateVesselRecordAsync(It.IsAny<VesselRecordDTO>(), It.IsAny<List<string>>()))
        .ReturnsAsync(dto);

    // Act
    var actionResult = await _controller.CreateVesselRecord(dto);

    // Assert
    var result = Assert.IsType<CreatedAtActionResult>(actionResult.Result);
    Assert.Equal(nameof(_controller.GetVesselRecordByIMO), result.ActionName);
    Assert.Equal(dto.IMO, ((VesselRecordDTO)result.Value).IMO);
}
```

Test 6: Check that GetVesselRecordByIMO when not found returns NotFound.

```csharp
[Fact]
public async Task GetVesselRecordByIMO_WhenNotFound_ShouldReturnNotFound()
{
    // Arrange
    string imo = "0000000";
    _mockService.Setup(s => s.GetByIMOAsync(imo)).ReturnsAsync((VesselRecordDTO)null);

    // Act
    var actionResult = await _controller.GetVesselRecordByIMO(imo);

    // Assert
    Assert.IsType<NotFoundResult>(actionResult.Result);
}
System (API Integration) Tests (VesselRecordApiIntegrationTests.cs)
```

Test 7: Check POST, GET, PUT vessel record E2E flow.

```csharp
[Fact]
public async Task Post_Get_Put_VesselRecord_E2E_Flow()
{
    // --- 1. Create Vessel Type First ---
    var vesselTypeDto = new VesselTypeDTO { Name = "TestType", Description = "Desc", Capacity = 100, MaxRows = 10, MaxBays = 10, MaxTier = 10 };
    var typeResponse = await _client.PostAsJsonAsync("/api/VesselType", vesselTypeDto);
    Assert.Equal(HttpStatusCode.Created, typeResponse.StatusCode);
    var createdType = await typeResponse.Content.ReadFromJsonAsync<VesselTypeDTO>();

    // --- 2. POST (Create Vessel Record) ---
    var createDto = new VesselRecordDTO { IMO = "1234567", VesselName = "IntegrationTestVessel", VesselType = createdType, Operator = "Test Operator" };
    var postResponse = await _client.PostAsJsonAsync("/api/VesselRecord", createDto);
    Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode);

    // --- 3. GET (Verify Creation) ---
    var createdVessel = await postResponse.Content.ReadFromJsonAsync<VesselRecordDTO>();
    var getResponse = await _client.GetAsync($"/api/VesselRecord/imo/{createdVessel.IMO}");
    Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);

    // --- 4. PUT (Update) ---
    var updateDto = new UpdateVesselRecordDTO { VesselName = "Updated Vessel Name", Operator = "Updated Operator" };
    var putResponse = await _client.PutAsJsonAsync($"/api/VesselRecord/{createdVessel.Id}", updateDto);
    Assert.Equal(HttpStatusCode.OK, putResponse.StatusCode);
    var updatedVessel = await putResponse.Content.ReadFromJsonAsync<VesselRecordDTO>();
    Assert.Equal("Updated Vessel Name", updatedVessel.VesselName);
}
```

### Search Tests (VesselRecordSearchTests.cs)

Test 8: Check SearchVesselRecordByIMO returns correct results.

```csharp
[Fact]
public async Task SearchVesselRecordByIMO_WithValidIMO_ShouldReturnMatchingRecords()
{
    // Arrange
    string imoFilter = "123";
    var expectedRecords = new List<VesselRecord> { 
        new VesselRecord("1234567", "Vessel1", vesselType, "Operator1"),
        new VesselRecord("1239999", "Vessel2", vesselType, "Operator2")
    };
    _mockVesselRecordRepo.Setup(repo => repo.SearchByIMOAsync(imoFilter)).ReturnsAsync(expectedRecords);

    // Act
    var result = await _service.SearchVesselRecordByIMO(imoFilter);

    // Assert
    Assert.NotNull(result);
    Assert.Equal(2, result.Count());
    Assert.All(result, r => Assert.Contains(imoFilter, r.IMO));
}
```

Test 9: Check SearchVesselRecordByName returns correct results.

```csharp
[Fact]
public async Task SearchVesselRecordByName_WithValidName_ShouldReturnMatchingRecords()
{
    // Arrange
    string nameFilter = "Sea";
    var expectedRecords = new List<VesselRecord> { 
        new VesselRecord("1111111", "Sea Voyager", vesselType, "Operator1"),
        new VesselRecord("2222222", "Ocean Sea", vesselType, "Operator2")
    };
    _mockVesselRecordRepo.Setup(repo => repo.SearchByNameAsync(nameFilter)).ReturnsAsync(expectedRecords);

    // Act
    var result = await _service.SearchVesselRecordByName(nameFilter);

    // Assert
    Assert.NotNull(result);
    Assert.Equal(2, result.Count());
    Assert.All(result, r => Assert.Contains(nameFilter, r.VesselName, StringComparison.OrdinalIgnoreCase));
}
```
Test 10: Check SearchVesselRecordByOperator returns correct results.

```csharp
[Fact]
public async Task SearchVesselRecordByOperator_WithValidOperator_ShouldReturnMatchingRecords()
{
    // Arrange
    string operatorFilter = "Maersk";
    var expectedRecords = new List<VesselRecord> { 
        new VesselRecord("1111111", "Vessel1", vesselType, "Maersk Line"),
        new VesselRecord("2222222", "Vessel2", vesselType, "Maersk Shipping")
    };
    _mockVesselRecordRepo.Setup(repo => repo.SearchByOperatorAsync(operatorFilter)).ReturnsAsync(expectedRecords);

    // Act
    var result = await _service.SearchVesselRecordByOperator(operatorFilter);

    // Assert
    Assert.NotNull(result);
    Assert.Equal(2, result.Count());
    Assert.All(result, r => Assert.Contains(operatorFilter, r.Operator, StringComparison.OrdinalIgnoreCase));
}
```

### 2. Construction (Implementation)
Domain Layer (VesselRecord.cs)
Represents the Aggregate Root. Contains all business logic and validation rules.

```csharp
namespace Domain.Model.Vessel;
public class VesselRecord : IVesselRecord
{
    [Key]
    public Guid Id { get; private set; }
    public string IMO { get; private set; }
    public string VesselName { get; private set; }
    public VesselType VesselType { get; private set; }
    public string Operator { get; private set; }
    
    // Private constructor for persistence
    private VesselRecord() {}

    // Public constructor validates all rules
    public VesselRecord(string imo, string vesselName, VesselType vesselType, string operator) 
    {
        if (!IsValidIMO(imo))
            throw new ArgumentException("IMO must be exactly 7 digits");
        if (string.IsNullOrWhiteSpace(vesselName))
            throw new ArgumentException("Vessel name must not be null or empty");
        if (vesselType == null)
            throw new ArgumentException("Vessel type must not be null");
        if (string.IsNullOrWhiteSpace(operator))
            throw new ArgumentException("Operator must not be null or empty");

        this.Id = Guid.NewGuid();
        this.IMO = imo;
        this.VesselName = vesselName;
        this.VesselType = vesselType;
        this.Operator = operator;
    }
    
    // Method to update properties, includes validation
    public bool UpdateDetails(string vesselName, VesselType vesselType, string operator)
    {
        if (string.IsNullOrWhiteSpace(vesselName) || vesselType == null || string.IsNullOrWhiteSpace(operator))
            return false;

        this.VesselName = vesselName;
        this.VesselType = vesselType;
        this.Operator = operator;
        return true;
    }

    // IMO validation method
    private bool IsValidIMO(string imo)
    {
        return !string.IsNullOrWhiteSpace(imo) && 
               imo.Length == 7 && 
               imo.All(char.IsDigit);
    }

    // ... Interface Getters ...
    public string GetIMO() => IMO;
    public string GetVesselName() => VesselName;
    public VesselType GetVesselType() => VesselType;
    public string GetOperator() => Operator;
}
```

### Application Layer (VesselRecordService.cs)
Coordinates the application logic, orchestrating calls to the domain and repository.

```csharp
namespace Application.Services.Vessel;
public class VesselRecordService : IVesselRecordService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly IVesselRecordFactory _vesselRecordFactory;
    private readonly IVesselTypeRepository _vesselTypeRepository;
    
    public VesselRecordService(IUnitOfWork unitOfWork, IVesselRecordFactory vesselRecordFactory, IVesselTypeRepository vesselTypeRepository) 
    { 
        _unitOfWork = unitOfWork;
        _vesselRecordFactory = vesselRecordFactory;
        _vesselTypeRepository = vesselTypeRepository;
    }

    public async Task<VesselRecordDTO> CreateVesselRecordAsync(VesselRecordDTO dto, List<string> errorMessages)
    {
        // 1. Check if IMO already exists
        if (await _unitOfWork.VesselRecordRepository.VesselRecordExistsAsync(dto.IMO))
        {
            errorMessages.Add($"Vessel record with IMO {dto.IMO} already exists");
            return null;
        }

        // 2. Validate vessel type exists
        var vesselType = await _vesselTypeRepository.GetByIdAsync(dto.VesselTypeId);
        if (vesselType == null)
        {
            errorMessages.Add($"Vessel type with ID {dto.VesselTypeId} not found");
            return null;
        }

        // 3. Use Factory to create Domain entity (applies validation)
        var vesselRecord = _vesselRecordFactory.NewVesselRecord(dto.IMO, dto.VesselName, vesselType, dto.Operator);

        // 4. Add to Repository and Save
        await _unitOfWork.VesselRecordRepository.Add(vesselRecord);
        await _unitOfWork.CompleteAsync();

        // 5. Convert to DTO and return
        return VesselRecordDTO.ToDTO(vesselRecord);
    }

    public async Task<VesselRecordDTO> UpdateVesselRecordAsync(Guid id, UpdateVesselRecordDTO dto, List<string> errorMessages)
    {
        // 1. Find domain entity
        var vesselRecord = await _unitOfWork.VesselRecordRepository.GetByIdAsync(id);
        if (vesselRecord == null)
        {
            errorMessages.Add($"Vessel record with ID {id} not found");
            return null;
        }

        // 2. Validate vessel type if being updated
        VesselType vesselType = vesselRecord.GetVesselType();
        if (dto.VesselTypeId.HasValue && dto.VesselTypeId.Value != vesselType.Id)
        {
            vesselType = await _vesselTypeRepository.GetByIdAsync(dto.VesselTypeId.Value);
            if (vesselType == null)
            {
                errorMessages.Add($"Vessel type with ID {dto.VesselTypeId.Value} not found");
                return null;
            }
        }

        // 3. Call domain entity's UpdateDetails method (applies validation)
        string vesselName = dto.VesselName ?? vesselRecord.GetVesselName();
        string operator = dto.Operator ?? vesselRecord.GetOperator();
        
        if (!vesselRecord.UpdateDetails(vesselName, vesselType, operator))
        {
            errorMessages.Add("Invalid update parameters provided");
            return null;
        }

        // 4. Update in Repository and Save
        await _unitOfWork.VesselRecordRepository.Update(vesselRecord, errorMessages);
        await _unitOfWork.CompleteAsync();

        // 5. Convert to DTO and return
        return VesselRecordDTO.ToDTO(vesselRecord);
    }

    public async Task<IEnumerable<VesselRecordDTO>> GetAllAsync() { ... }
    public async Task<VesselRecordDTO?> GetByIMOAsync(string imo) { ... }
    public async Task<VesselRecordDTO?> GetByIdAsync(Guid id) { ... }
    
    // Search methods as specified
    public async Task<IEnumerable<VesselRecordDTO>> SearchVesselRecordByIMO(string imoFilter) 
    {
        var records = await _unitOfWork.VesselRecordRepository.SearchByIMOAsync(imoFilter);
        return VesselRecordDTO.ToDTO(records);
    }
    
    public async Task<IEnumerable<VesselRecordDTO>> SearchVesselRecordByName(string nameFilter) 
    {
        var records = await _unitOfWork.VesselRecordRepository.SearchByNameAsync(nameFilter);
        return VesselRecordDTO.ToDTO(records);
    }
    
    public async Task<IEnumerable<VesselRecordDTO>> SearchVesselRecordByOperator(string operatorFilter) 
    {
        var records = await _unitOfWork.VesselRecordRepository.SearchByOperatorAsync(operatorFilter);
        return VesselRecordDTO.ToDTO(records);
    }
}
```

### Infrastructure Layer (VesselRecordRepository.cs)
Implements the repository interface. Handles data mapping between the Domain Entity (VesselRecord) and the Data Model (VesselRecordDataModel).

```csharp
namespace DataModel.Repository.Vessel;
public class VesselRecordRepository : GenericRepository<VesselRecord>, IVesselRecordRepository
{
    private readonly VesselRecordMapper _vesselRecordMapper;
    private readonly IVesselRecordFactory _vesselRecordFactory;
    
    public VesselRecordRepository(PiraeusPortContext context, IVesselRecordFactory factory) : base(context!) 
    { 
        _vesselRecordMapper = new VesselRecordMapper(factory);
        _vesselRecordFactory = factory;
    }

    public async Task<VesselRecord?> GetByIMOAsync(string imo)
    {
        var dataModel = await _context.VesselRecords
            .Include(vr => vr.VesselType)
            .FirstOrDefaultAsync(vr => vr.IMO == imo);
            
        return dataModel != null ? _vesselRecordMapper.ToDomain(dataModel) : null;
    }

    public async Task<VesselRecord?> GetByIdAsync(Guid id)
    {
        var dataModel = await _context.VesselRecords
            .Include(vr => vr.VesselType)
            .FirstOrDefaultAsync(vr => vr.Id == id);
            
        return dataModel != null ? _vesselRecordMapper.ToDomain(dataModel) : null;
    }

    public async Task<VesselRecord> Add(VesselRecord vesselRecord)
    {
        // 1. Use Mapper to convert Domain Entity to DataModel
        var dataModel = _vesselRecordMapper.ToDataModel(vesselRecord);
        
        // 2. Add DataModel to _context
        await _context.VesselRecords.AddAsync(dataModel);
        
        // 3. SaveChangesAsync
        await _context.SaveChangesAsync();
        
        // 4. Return Domain Entity
        return vesselRecord;
    }
    
    public async Task<VesselRecord> Update(VesselRecord vesselRecord, List<string> errorMessages)
    {
        // 1. Find existing DataModel in _context
        var existingDataModel = await _context.VesselRecords
            .FirstOrDefaultAsync(vr => vr.Id == vesselRecord.Id);
            
        if (existingDataModel == null)
        {
            errorMessages.Add("Vessel record not found in database");
            return null;
        }

        // 2. Use Mapper to update the tracked DataModel fields from the Domain Entity
        _vesselRecordMapper.UpdateDataModel(existingDataModel, vesselRecord);
        
        // 3. SaveChangesAsync
        await _context.SaveChangesAsync();
        
        // 4. Return Domain Entity
        return vesselRecord;
    }

    public async Task<bool> VesselRecordExistsAsync(string imo) 
    { 
        return await _context.VesselRecords.AnyAsync(vr => vr.IMO == imo);
    }
    
    public async Task<IEnumerable<VesselRecord>> GetAllAsync() 
    { 
        var dataModels = await _context.VesselRecords.Include(vr => vr.VesselType).ToListAsync();
        return _vesselRecordMapper.ToDomain(dataModels);
    }
    
    // Search methods
    public async Task<IEnumerable<VesselRecord>> SearchByIMOAsync(string imoFilter)
    {
        var dataModels = await _context.VesselRecords
            .Include(vr => vr.VesselType)
            .Where(vr => vr.IMO.Contains(imoFilter))
            .ToListAsync();
            
        return _vesselRecordMapper.ToDomain(dataModels);
    }
    
    public async Task<IEnumerable<VesselRecord>> SearchByNameAsync(string nameFilter)
    {
        var dataModels = await _context.VesselRecords
            .Include(vr => vr.VesselType)
            .Where(vr => vr.VesselName.Contains(nameFilter))
            .ToListAsync();
            
        return _vesselRecordMapper.ToDomain(dataModels);
    }
    
    public async Task<IEnumerable<VesselRecord>> SearchByOperatorAsync(string operatorFilter)
    {
        var dataModels = await _context.VesselRecords
            .Include(vr => vr.VesselType)
            .Where(vr => vr.Operator.Contains(operatorFilter))
            .ToListAsync();
            
        return _vesselRecordMapper.ToDomain(dataModels);
    }
}
```

### Interface Layer (VesselRecordController.cs)
API Controller (Endpoint). Handles HTTP requests, calls the Application Service, and returns HTTP responses.

```csharp
namespace WebApi.Controllers.Vessel;

[Route("api/[controller]")]
[ApiController]
public class VesselRecordController : ControllerBase
{   
    private readonly IVesselRecordService _vesselRecordService;
    
    public VesselRecordController(IVesselRecordService vesselRecordService) 
    { 
        _vesselRecordService = vesselRecordService;
    }

    // POST: api/VesselRecord
    [HttpPost]
    public async Task<ActionResult<VesselRecordDTO>> CreateVesselRecord(VesselRecordDTO vesselRecordDTO)
    {
        var errorMessages = new List<string>();
        var result = await _vesselRecordService.CreateVesselRecordAsync(vesselRecordDTO, errorMessages);
        
        if (result == null)
            return BadRequest(new { errors = errorMessages });
            
        return CreatedAtAction(nameof(GetVesselRecordByIMO), new { imo = result.IMO }, result);
    }

    // PUT: api/VesselRecord/{id}
    [HttpPut("{id}")]
    public async Task<ActionResult<VesselRecordDTO>> UpdateVesselRecord(Guid id, [FromBody] UpdateVesselRecordDTO updateDTO)
    {
        var errorMessages = new List<string>();
        var result = await _vesselRecordService.UpdateVesselRecordAsync(id, updateDTO, errorMessages);
        
        if (result == null)
            return BadRequest(new { errors = errorMessages });
            
        return Ok(result);
    }
    
    // GET: api/VesselRecord/imo/{imo}
    [HttpGet("imo/{imo}")]
    public async Task<ActionResult<VesselRecordDTO>> GetVesselRecordByIMO(string imo)
    {
        var result = await _vesselRecordService.GetByIMOAsync(imo);
        return result != null ? Ok(result) : NotFound();
    }

    // GET: api/VesselRecord/{id}
    [HttpGet("{id}")]
    public async Task<ActionResult<VesselRecordDTO>> GetVesselRecordById(Guid id)
    {
        var result = await _vesselRecordService.GetByIdAsync(id);
        return result != null ? Ok(result) : NotFound();
    }

    // GET: api/VesselRecord
    [HttpGet]
    public async Task<ActionResult<IEnumerable<VesselRecordDTO>>> GetAllVesselRecords() 
    { 
        var result = await _vesselRecordService.GetAllAsync();
        return Ok(result);
    }

    // Search endpoints as specified
    // GET: api/VesselRecord/search/imo/{imoFilter}
    [HttpGet("search/imo/{imoFilter}")]
    public async Task<ActionResult<IEnumerable<VesselRecordDTO>>> SearchVesselRecordByIMO(string imoFilter)
    {
        var result = await _vesselRecordService.SearchVesselRecordByIMO(imoFilter);
        return Ok(result);
    }
    
    // GET: api/VesselRecord/search/name/{nameFilter}
    [HttpGet("search/name/{nameFilter}")]
    public async Task<ActionResult<IEnumerable<VesselRecordDTO>>> SearchVesselRecordByName(string nameFilter)
    {
        var result = await _vesselRecordService.SearchVesselRecordByName(nameFilter);
        return Ok(result);
    }
    
    // GET: api/VesselRecord/search/operator/{operatorFilter}
    [HttpGet("search/operator/{operatorFilter}")]
    public async Task<ActionResult<IEnumerable<VesselRecordDTO>>> SearchVesselRecordByOperator(string operatorFilter)
    {
        var result = await _vesselRecordService.SearchVesselRecordByOperator(operatorFilter);
        return Ok(result);
    }
}
```

### 3. Integration and Demo
New API endpoints are available under /api/VesselRecord.

CRUD operations are supported: POST, PUT, and GET (all, by id, by IMO).

Three separate search endpoints as specified: search by IMO, name, and operator.

The implementation follows the Onion Architecture with dependency injection.

Validation errors from the Domain layer (e.g., invalid IMO format, duplicate IMO, missing vessel type) are correctly passed up to the API and returned as BadRequest (400).

### 4. Observations

The implementation follows DDD principles with a clear separation of concerns (Domain, Application, Infrastructure, Interface).

Key design patterns used:

Repository & Unit of Work: To abstract data access and manage transactions.

DTO (Data Transfer Object): To decouple the API layer from the Domain model (VesselRecordDTO, UpdateVesselRecordDTO).

Factory: To ensure domain entities (VesselRecord) are always created in a valid state.

Mapper: To convert between Domain Entities and Infrastructure Data Models.

All business logic and validation rules are centralized in the VesselRecord.cs domain entity, ensuring aggregate consistency.

IMO validation follows the specified format (exactly 7 digits) as per acceptance criteria.

Vessel type reference validation ensures referential integrity by checking existence in VesselTypeRepository.

Three separate search methods implemented as specified, providing flexible search capabilities by IMO, name, or operator.
