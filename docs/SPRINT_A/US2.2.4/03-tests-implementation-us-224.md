# US2.2.4 - Manage Storage Area

As a Port Authority Officer, I want to register and update storage areas, so that (un)loading and storage operations can be assigned to the correct locations.

## Acceptance Criteria / Comments

- Each storage area must have a unique identifier, type (e.g., yard, warehouse), and location within the port.
- Storage areas must specify maximum capacity (in TEUs) and current occupancy.
- By default, a storage area serves the entire port (i.e., all docks). However, some storage areas (namely yards) may be constrained to serve only a few docks, usually the closest ones.
- Complementary information, such as the distance between docks and storage areas, must be manually recorded to support future logistics planning and optimization.
- Updates to storage areas must not allow the current occupancy to exceed maximum capacity.

---

## 1. Tests

### Domain Tests (`StorageAreaDomainTests.cs`)

**Test 1:** Constructor with valid parameters creates instance.

```csharp
[Fact]
public void Constructor_WithValidParameters_ShouldCreateInstance()
{
    // Arrange
    string id = "STO0000001";
    string location = "Warehouse A";
    string name = "Main Warehouse";
    var type = StorageAreaType.Warehouse;
    int capacity = 1000;

    // Act
    var storageArea = new Domain.Model.StorageArea.StorageArea(id, location, name, type, capacity);

    // Assert
    Assert.NotNull(storageArea);
    Assert.Equal(id, storageArea.Id.Value);
    Assert.Equal(name, storageArea.Name);
    Assert.Equal(location, storageArea.Location.Value);
    Assert.Equal(type, storageArea.Type);
    Assert.Equal(capacity, storageArea.MaximumCapacityTEUs);
    Assert.Equal(0, storageArea.CurrentOccupancyTEUs);
}
```

**Test 2:** Invalid ID must throw.

```csharp
[Theory]
[InlineData(null)]
[InlineData("")]
[InlineData("   ")]
[InlineData("INV001")]
public void Constructor_WithInvalidIdValue_ShouldThrowArgumentException(string invalidId)
{
    var ex = Assert.Throws<ArgumentException>(() =>
        new Domain.Model.StorageArea.StorageArea(invalidId, "Location", "Name", StorageAreaType.Yard, 100)
    );
    Assert.Contains("StorageArea ID is invalid. Must start with 'STO' prefix.", ex.Message);
}
```

**Test 3:** Invalid capacity must throw.

```csharp
[Theory]
[InlineData(0)]
[InlineData(-100)]
public void Constructor_WithInvalidCapacity_ShouldThrowArgumentException(int invalidCapacity)
{
    var ex = Assert.Throws<ArgumentException>(() =>
        new Domain.Model.StorageArea.StorageArea("STO0000001", "Location", "Name", StorageAreaType.Yard, invalidCapacity)
    );
    Assert.Contains("Invalid arguments passed to StorageArea constructor", ex.Message);
}
```

**Test 4:** UpdateCapacity happy path.

```csharp
[Fact]
public void UpdateCapacity_WithValidCapacity_ShouldUpdateProperty()
{
    var storageArea = new Domain.Model.StorageArea.StorageArea("STO0000001", "Location", "Name", StorageAreaType.Yard, 100);
    bool result = storageArea.UpdateCapacity(200);
    Assert.True(result);
    Assert.Equal(200, storageArea.MaximumCapacityTEUs);
}
```

**Test 5:** UpdateCapacity must not allow below current occupancy.

```csharp
[Fact]
public void UpdateCapacity_WhenNewCapacityIsLessThanOccupancy_ShouldReturnFalseAndNotUpdate()
{
    var sa = new Domain.Model.StorageArea.StorageArea("STO0000001", "Location", "Name", StorageAreaType.Yard, 100);
    sa.UpdateOccupancy(50);
    bool result = sa.UpdateCapacity(40);
    Assert.False(result);
    Assert.Equal(100, sa.MaximumCapacityTEUs);
}
```

**Test 6:** UpdateOccupancy must not exceed capacity.

```csharp
[Fact]
public void UpdateOccupancy_WhenExceedsCapacity_ShouldReturnFalseAndNotUpdate()
{
    var sa = new Domain.Model.StorageArea.StorageArea("STO0000001", "Location", "Name", StorageAreaType.Yard, 100);
    bool result = sa.UpdateOccupancy(101);
    Assert.False(result);
    Assert.Equal(0, sa.CurrentOccupancyTEUs);
}
```

### Application Service Tests (`StorageAreaServiceTests.cs`)

**Test 7:** Create with valid DTO returns DTO and saves.

```csharp
[Fact]
public async Task CreateStorageAreaAsync_WithValidDTO_ShouldReturnDTO()
{
    // Arrange
    var dto = new NoIdStorageAreaDTO
    {
        Name = "Test Yard",
        Location = "Location A",
        Type = "Yard",
        MaximumCapacityTEUs = 1000,
        CurrentOccupancyTEUs = 0
    };

    var expectedIdValue = "STO0000001";
    var storageArea = new Domain.Model.StorageArea.StorageArea(
        expectedIdValue, dto.Location, dto.Name, StorageAreaType.Yard, dto.MaximumCapacityTEUs);

    _mockStorageAreaRepo.Setup(r => r.GetLastStorageAreaIdAsync())
        .ReturnsAsync((Identifier?)null);

    _mockStorageAreaFactory.Setup(f => f.NewStorageArea(
        It.Is<Identifier>(id => id.Value == expectedIdValue),
        dto.Name, dto.Location, dto.Type, dto.MaximumCapacityTEUs))
        .Returns(storageArea);

    // Act
    var result = await _service.CreateStorageAreaAsync(dto);

    // Assert
    Assert.NotNull(result);
    Assert.Equal(expectedIdValue, result.Id);
    Assert.Equal(dto.Name, result.Name);
    _mockStorageAreaRepo.Verify(r => r.Add(It.IsAny<Domain.Model.StorageArea.StorageArea>()), Times.Once);
    _mockUnitOfWork.Verify(u => u.CompleteAsync(), Times.Once);
}
```

**Test 8:** Create must fail when occupancy exceeds capacity.

```csharp
[Fact]
public async Task CreateStorageAreaAsync_WithOccupancyExceedingCapacity_ShouldThrowArgumentException()
{
    var dto = new NoIdStorageAreaDTO
    {
        Name = "Invalid Yard",
        Location = "Location B",
        Type = "Yard",
        MaximumCapacityTEUs = 100,
        CurrentOccupancyTEUs = 101
    };

    var storageArea = new Domain.Model.StorageArea.StorageArea(
        "STO0000001", dto.Location, dto.Name, StorageAreaType.Yard, dto.MaximumCapacityTEUs);

    _mockStorageAreaRepo.Setup(r => r.GetLastStorageAreaIdAsync())
        .ReturnsAsync((Identifier?)null);

    _mockStorageAreaFactory.Setup(f => f.NewStorageArea(
        It.IsAny<Identifier>(), dto.Name, dto.Location, dto.Type, dto.MaximumCapacityTEUs))
        .Returns(storageArea);

    var ex = await Assert.ThrowsAsync<ArgumentException>(() => _service.CreateStorageAreaAsync(dto));
    Assert.Equal("Occupancy cannot exceed maximum capacity.", ex.Message);

    _mockStorageAreaRepo.Verify(r => r.Add(It.IsAny<Domain.Model.StorageArea.StorageArea>()), Times.Never);
    _mockUnitOfWork.Verify(u => u.CompleteAsync(), Times.Never);
}
```

**Test 9:** Get by id not found returns null.

```csharp
[Fact]
public async Task GetStorageAreaByIdAsync_WhenNotFound_ShouldReturnNull()
{
    _mockStorageAreaRepo.Setup(r => r.GetById("STO9999999"))
        .Returns((Domain.Model.StorageArea.StorageArea?)null);

    var result = await _service.GetStorageAreaByIdAsync("STO9999999");
    Assert.Null(result);
}
```

**Test 10:** Update not found returns null and does not save.

```csharp
[Fact]
public async Task UpdateStorageAreaAsync_WhenStorageAreaNotFound_ShouldReturnNull()
{
    var dto = new NoIdStorageAreaDTO { Name = "New Name" };
    _mockStorageAreaRepo.Setup(r => r.GetById("STO9999999"))
        .Returns((Domain.Model.StorageArea.StorageArea?)null);

    var result = await _service.UpdateStorageAreaAsync("STO9999999", dto);
    Assert.Null(result);
    _mockUnitOfWork.Verify(u => u.CompleteAsync(), Times.Never);
}
```

**Test 11:** Delete success and delete not found.

```csharp
[Fact]
public async Task DeleteStorageAreaAsync_WhenFound_ShouldReturnTrue()
{
    var sa = new Domain.Model.StorageArea.StorageArea("STO1234567", "Loc", "ToDelete", StorageAreaType.Container, 100);
    _mockStorageAreaRepo.Setup(r => r.GetById("STO1234567")).Returns(sa);

    var ok = await _service.DeleteStorageAreaAsync("STO1234567");
    Assert.True(ok);
    _mockStorageAreaRepo.Verify(r => r.Remove(sa), Times.Once);
    _mockUnitOfWork.Verify(u => u.CompleteAsync(), Times.Once);
}

[Fact]
public async Task DeleteStorageAreaAsync_WhenNotFound_ShouldReturnFalse()
{
    _mockStorageAreaRepo.Setup(r => r.GetById("STO9999999")).Returns((Domain.Model.StorageArea.StorageArea?)null);
    var ok = await _service.DeleteStorageAreaAsync("STO9999999");
    Assert.False(ok);
    _mockUnitOfWork.Verify(u => u.CompleteAsync(), Times.Never);
}
```

### Controller Tests (`StorageAreaControllerTests.cs`)

**Test 12:** Create valid returns 201 Created.

```csharp
[Fact]
public async Task CreateStorageArea_WithValidDTO_ShouldReturnCreated()
{
    var input = new NoIdStorageAreaDTO { Name = "Area Teste", Type = "Yard", MaximumCapacityTEUs = 100 };
    var returned = new StorageAreaDTO { Id = "STO0000001", Name = "Area Teste" };

    _mockService.Setup(s => s.CreateStorageAreaAsync(It.IsAny<NoIdStorageAreaDTO>())).ReturnsAsync(returned);

    var actionResult = await _controller.CreateStorageArea(input);

    var result = Assert.IsType<CreatedResult>(actionResult);
    var dto = Assert.IsType<StorageAreaDTO>(result.Value);
    Assert.Equal(returned.Id, dto.Id);
    Assert.Equal((int)System.Net.HttpStatusCode.Created, result.StatusCode);
}
```

**Test 13:** Create invalid returns 400 BadRequest.

```csharp
[Fact]
public async Task CreateStorageArea_WhenServiceThrows_ShouldReturnBadRequest()
{
    var input = new NoIdStorageAreaDTO { Name = "Invalid", MaximumCapacityTEUs = 0 };

    _mockService.Setup(s => s.CreateStorageAreaAsync(It.IsAny<NoIdStorageAreaDTO>()))
        .ThrowsAsync(new ArgumentException("Capacidade inválida."));

    var actionResult = await _controller.CreateStorageArea(input);

    var result = Assert.IsType<BadRequestObjectResult>(actionResult);
    Assert.Contains("Capacidade inválida.", result.Value.ToString());
}
```

**Test 14:** Get by id OK and NotFound.

```csharp
[Fact]
public async Task GetStorageAreaById_WhenFound_ShouldReturnOk()
{
    var returned = new StorageAreaDTO { Id = "STO0000005", Name = "Found Area" };
    _mockService.Setup(s => s.GetStorageAreaByIdAsync("STO0000005")).ReturnsAsync(returned);

    var actionResult = await _controller.GetStorageAreaById("STO0000005");

    var result = Assert.IsType<OkObjectResult>(actionResult);
    var dto = Assert.IsType<StorageAreaDTO>(result.Value);
    Assert.Equal("STO0000005", dto.Id);
}

[Fact]
public async Task GetStorageAreaById_WhenNotFound_ShouldReturnNotFound()
{
    _mockService.Setup(s => s.GetStorageAreaByIdAsync("STO9999999")).ReturnsAsync((StorageAreaDTO)null);

    var action = await _controller.GetStorageAreaById("STO9999999");

    Assert.IsType<NotFoundObjectResult>(action);
}
```

**Test 15:** Update OK and NotFound.

```csharp
[Fact]
public async Task UpdateStorageArea_WithValidDTO_ShouldReturnOk()
{
    var input = new NoIdStorageAreaDTO { Name = "New Name", MaximumCapacityTEUs = 200 };
    var updated = new StorageAreaDTO { Id = "STO0000002", Name = "New Name", MaximumCapacityTEUs = 200 };

    _mockService.Setup(s => s.UpdateStorageAreaAsync("STO0000002", It.IsAny<NoIdStorageAreaDTO>()))
        .ReturnsAsync(updated);

    var action = await _controller.UpdateStorageArea("STO0000002", input);

    var result = Assert.IsType<OkObjectResult>(action);
    var dto = Assert.IsType<StorageAreaDTO>(result.Value);
    Assert.Equal("New Name", dto.Name);
    Assert.Equal(200, dto.MaximumCapacityTEUs);
}

[Fact]
public async Task UpdateStorageArea_WhenNotFound_ShouldReturnNotFound()
{
    var input = new NoIdStorageAreaDTO { Name = "Updater" };

    _mockService.Setup(s => s.UpdateStorageAreaAsync("STO0000000", It.IsAny<NoIdStorageAreaDTO>()))
        .ReturnsAsync((StorageAreaDTO)null);

    var action = await _controller.UpdateStorageArea("STO0000000", input);

    Assert.IsType<NotFoundObjectResult>(action);
}
```

**Test 16:** Delete NoContent and NotFound.

```csharp
[Fact]
public async Task DeleteStorageArea_WhenSuccessful_ShouldReturnNoContent()
{
    _mockService.Setup(s => s.DeleteStorageAreaAsync("STO0000003")).ReturnsAsync(true);

    var action = await _controller.DeleteStorageArea("STO0000003");

    Assert.IsType<NoContentResult>(action);
}

[Fact]
public async Task DeleteStorageArea_WhenNotFound_ShouldReturnNotFound()
{
    _mockService.Setup(s => s.DeleteStorageAreaAsync("STO9999998")).ReturnsAsync(false);

    var action = await _controller.DeleteStorageArea("STO9999998");

    Assert.IsType<NotFoundObjectResult>(action);
}
```

### System (API Integration) Tests (`StorageAreaApiIntegrationTests.cs`)

**Test 17:** Complete E2E flow: POST → GET → PUT → DELETE.

```csharp
[Fact]
public async Task Post_Get_Put_Delete_StorageArea_E2E_Flow()
{
    // 1) POST
    var createDto = new NoIdStorageAreaDTO
    {
        Name = "TestYard",
        Location = "Sector A",
        Type = "Yard",
        MaximumCapacityTEUs = 500,
        CurrentOccupancyTEUs = 50
    };
    var post = await _client.PostAsJsonAsync("/api/StorageArea", createDto);
    Assert.Equal(HttpStatusCode.Created, post.StatusCode);
    var created = await post.Content.ReadFromJsonAsync<StorageAreaDTO>();
    Assert.NotNull(created?.Id);

    // 2) GET
    var get = await _client.GetAsync($"/api/StorageArea/{created!.Id}");
    Assert.Equal(HttpStatusCode.OK, get.StatusCode);
    var fetched = await get.Content.ReadFromJsonAsync<StorageAreaDTO>();
    Assert.Equal(createDto.Name, fetched!.Name);
    Assert.Equal(50, fetched.CurrentOccupancyTEUs);

    // 3) PUT
    var updateDto = new NoIdStorageAreaDTO
    {
        Name = "UpdatedYard",
        Location = "Sector B",
        Type = "Warehouse",
        MaximumCapacityTEUs = 700,
        CurrentOccupancyTEUs = 50
    };
    var put = await _client.PutAsJsonAsync($"/api/StorageArea/{created.Id}", updateDto);
    Assert.Equal(HttpStatusCode.OK, put.StatusCode);
    var updated = await put.Content.ReadFromJsonAsync<StorageAreaDTO>();
    Assert.Equal("UpdatedYard", updated!.Name);
    Assert.Equal(700, updated.MaximumCapacityTEUs);
    Assert.Equal("Warehouse", updated.Type);

    // 4) DELETE
    var del = await _client.DeleteAsync($"/api/StorageArea/{created.Id}");
    Assert.Equal(HttpStatusCode.NoContent, del.StatusCode);

    // Verify deletion
    var verify = await _client.GetAsync($"/api/StorageArea/{created.Id}");
    Assert.Equal(HttpStatusCode.NotFound, verify.StatusCode);
}
```

**Test 18:** POST invalid capacity returns BadRequest.

```csharp
[Fact]
public async Task Post_StorageAreaWithInvalidCapacity_ShouldReturnBadRequest()
{
    var invalid = new NoIdStorageAreaDTO
    {
        Name = "InvalidArea",
        Location = "Sector Z",
        Type = "Yard",
        MaximumCapacityTEUs = 0,
        CurrentOccupancyTEUs = 0
    };
    var response = await _client.PostAsJsonAsync("/api/StorageArea", invalid);
    Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
}
```

---

## 2. Construction (Implementation)

### Domain Layer (`StorageArea.cs`)

```csharp
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using Domain.Model.Shared;

namespace Domain.Model.StorageArea
{
    public class StorageArea : IStorageArea
    {
        [Key]
        private Identifier _id;

        private string _name;
        private Location _location;
        private StorageAreaType _type;
        private int _maximumCapacityTEUs;
        private int _currentOccupancyTEUs;
        private List<Identifier> _servedDockIds;
        private Dictionary<Identifier, double> _dockDistances;

        public Identifier Id => _id;
        public string Name { get => _name; set => _name = value; }
        public Location Location { get => _location; set => _location = value; }
        public StorageAreaType Type { get => _type; set => _type = value; }
        public int MaximumCapacityTEUs => _maximumCapacityTEUs;
        public int CurrentOccupancyTEUs => _currentOccupancyTEUs;
        public IReadOnlyList<Identifier> ServedDockIds => _servedDockIds.AsReadOnly();
        public IReadOnlyDictionary<Identifier, double> DockDistances => _dockDistances;

        private StorageArea()
        {
            _servedDockIds = new List<Identifier>();
            _dockDistances = new Dictionary<Identifier, double>();
        }

        public StorageArea(string idValue, string locationValue, string name, StorageAreaType type, int maximumCapacityTEUs)
        {
            if (!IsValidParameters(name, maximumCapacityTEUs))
                throw new ArgumentException("Invalid arguments passed to StorageArea constructor. Check Name or Capacity.");

            if (string.IsNullOrWhiteSpace(idValue) || !idValue.StartsWith("STO"))
                throw new ArgumentException("StorageArea ID is invalid. Must start with 'STO' prefix.");

            _id = new Identifier(idValue);
            _location = new Location(locationValue);
            _name = name;
            _type = type;
            _maximumCapacityTEUs = maximumCapacityTEUs;
            _currentOccupancyTEUs = 0;
            _servedDockIds = new List<Identifier>();
            _dockDistances = new Dictionary<Identifier, double>();
        }

        private bool IsValidParameters(string name, int capacity)
        {
            if (string.IsNullOrWhiteSpace(name) || name.Length > 100)
                return false;

            if (capacity <= 0)
                return false;

            return true;
        }

        public bool UpdateLocation(string locationValue)
        {
            try
            {
                _location = new Location(locationValue);
                return true;
            }
            catch (ArgumentException)
            {
                return false;
            }
        }

        public bool UpdateName(string name)
        {
            if (string.IsNullOrWhiteSpace(name) || name.Length > 100)
                return false;

            _name = name;
            return true;
        }

        public bool UpdateType(StorageAreaType type)
        {
            _type = type;
            return true;
        }

        public bool UpdateCapacity(int newMaximumCapacity)
        {
            if (newMaximumCapacity <= 0)
                return false;

            if (newMaximumCapacity < _currentOccupancyTEUs)
                return false;

            _maximumCapacityTEUs = newMaximumCapacity;
            return true;
        }

        public bool UpdateOccupancy(int newOccupancy)
        {
            if (newOccupancy < 0)
                return false;

            if (newOccupancy > _maximumCapacityTEUs)
                return false;

            _currentOccupancyTEUs = newOccupancy;
            return true;
        }

        public bool AddServedDock(Identifier dockId)
        {
            if (dockId == null || _servedDockIds.Contains(dockId))
                return false;

            _servedDockIds.Add(dockId);
            return true;
        }

        public bool RemoveServedDock(Identifier dockId)
        {
            if (dockId == null || !_servedDockIds.Contains(dockId))
                return false;

            _servedDockIds.Remove(dockId);
            _dockDistances.Remove(dockId);
            return true;
        }

        public bool SetDockDistance(Identifier dockId, double distanceInMeters)
        {
            if (distanceInMeters < 0)
                return false;

            if (!_servedDockIds.Contains(dockId))
                return false;

            _dockDistances[dockId] = distanceInMeters;
            return true;
        }

        public bool ServesAllDocks() => _servedDockIds.Count == 0;

        public bool ServesDock(Identifier dockId) => ServesAllDocks() || _servedDockIds.Contains(dockId);

        public int GetAvailableCapacity() => _maximumCapacityTEUs - _currentOccupancyTEUs;

        public double GetOccupancyPercentage() =>
            _currentOccupancyTEUs > 0 ? (double)_currentOccupancyTEUs / _maximumCapacityTEUs * 100 : 0;

        public double? GetDockDistance(Identifier dockId) =>
            _dockDistances.ContainsKey(dockId) ? _dockDistances[dockId] : (double?)null;

        // --- Explicit getters required by IStorageArea ---
        public Identifier GetId() => this.Id;
        public Location GetLocation() => this.Location;
        public string GetName() => this.Name;
        public StorageAreaType GetType() => this.Type;
        public int GetMaximumCapacityTEUs() => this.MaximumCapacityTEUs;
        public int GetCurrentOccupancyTEUs() => this.CurrentOccupancyTEUs;
        public IEnumerable<Identifier> GetServedDockIds() => this.ServedDockIds.AsEnumerable();
        public IReadOnlyDictionary<Identifier, double> GetDockDistances() => this.DockDistances;
    }
}
```

---

## 3. Integration and Demo

- Endpoints available at `/api/StorageArea`
- CRUD operations: POST, PUT, GET, DELETE
- Validation errors (e.g., capacity/occupancy) are returned as `400 BadRequest`
- IDs follow the pattern "STO" + sequence (e.g., `STO0000001`)

---

## 4. Observations

Implementation follows **DDD / Onion Architecture**, keeping separation of concerns:

- **Domain**: business rules and invariants (ID validity, capacity, occupancy, served docks, distances)
- **Application**: orchestration and transactions (UoW, Repository, Factory)
- **Infrastructure**: mapping and persistence
- **Interface**: Controllers/HTTP

### Domain Rules Applied

1. ID must start with "STO" (simple prefix validation).
2. Max capacity > 0; Occupancy ∈ [0, MaxCapacity].
3. Updating capacity cannot violate current occupancy.
4. By default, a storage area serves all docks (`ServesAllDocks()` true when list is empty).
5. Distances can only be defined for docks explicitly served (when not serving all).
