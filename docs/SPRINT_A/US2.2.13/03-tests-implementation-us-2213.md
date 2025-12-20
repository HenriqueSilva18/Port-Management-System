# US2.2.13 - Manage Qualification

## 1. Tests

### Domain Tests (QualificationDomainTests.cs)

**Test 1:** Check that constructor creates instance with valid parameters.
```csharp
[Fact]
public void Constructor_WithValidParameters_ShouldCreateInstance()
{
    // Arrange
    var id = new Identifier("QUA1234567");
    var name = "Marine Engineering";

    // Act
    var qualification = new Qualification(id, name);

    // Assert
    Assert.NotNull(qualification);
    Assert.Equal(id, qualification.Code);
    Assert.Equal(name, qualification.Name);
}
```

**Test 2:** Check that constructor throws ArgumentException for null or empty name.
```csharp
[Theory]
[InlineData("")]
[InlineData(" ")]
[InlineData(null)]
public void Constructor_WithNullOrEmptyName_ShouldThrowArgumentException(string? invalidName)
{
    // Arrange
    var id = new Identifier("QUA1234567");

    // Act & Assert
    var ex = Assert.Throws<ArgumentException>(() => new Qualification(id, invalidName!));
    Assert.Contains("Name cannot be empty.", ex.Message);
}
```

**Test 3:** Check that constructor throws ArgumentException for name too short or single-word.
```csharp
[Theory]
[InlineData("A")]
[InlineData("Training")]
public void Constructor_WithSingleWordOrTooShortName_ShouldThrowArgumentException(string invalidName)
{
    // Arrange
    var id = new Identifier("QUA1234567");

    // Act & Assert
    var ex = Assert.Throws<ArgumentException>(() => new Qualification(id, invalidName));

    if (invalidName.Length < 2)
        Assert.Contains("Name must be between 2 and 150 characters.", ex.Message);
    else
        Assert.Contains("Name must contain at least two words.", ex.Message);
}
```

**Test 4:** Check that constructor throws ArgumentException for too long name.
```csharp
[Fact]
public void Constructor_WithTooLongName_ShouldThrowArgumentException()
{
    // Arrange
    var id = new Identifier("QUA1234567");
    string longName = new string('A', 151);

    // Act & Assert
    var ex = Assert.Throws<ArgumentException>(() => new Qualification(id, longName));
    Assert.Contains("Name must be between 2 and 150 characters.", ex.Message);
}
```

**Test 5:** Check that constructor trims name.
```csharp
[Fact]
public void Constructor_WithExtraSpaces_ShouldTrimName()
{
    // Arrange
    var id = new Identifier("QUA1234567");
    var name = "  Vessel Management  ";

    // Act
    var qualification = new Qualification(id, name);

    // Assert
    Assert.Equal("Vessel Management", qualification.Name);
}
```

**Test 6:** Check that Identifier equality works properly.
```csharp
[Fact]
public void Equals_WithSameIdentifierValue_ShouldReturnTrue()
{
    // Arrange
    var id1 = new Identifier("QUA0000001");
    var id2 = new Identifier("QUA0000001");

    // Act & Assert
    Assert.True(id1.Equals(id2));
    Assert.True(id1 == id2);
}
```

**Test 7:** Check that Identifier inequality works properly.
```csharp
[Fact]
public void Equals_WithDifferentIdentifierValue_ShouldReturnFalse()
{
    // Arrange
    var id1 = new Identifier("QUA0000001");
    var id2 = new Identifier("QUA0000002");

    // Act & Assert
    Assert.False(id1.Equals(id2));
    Assert.True(id1 != id2);
}
```

### Application Service Tests (QualificationServiceTests.cs)

**Test 8:** Check that CreateQualificationAsync returns DTO with valid data.
```csharp
[Fact]
public async Task CreateQualificationAsync_WithValidData_ShouldReturnDTO()
{
    // Arrange
    var inputDto = new NameQualificationDTO { Name = "Marine Engineering" };
    var realQualification = new Qualification(new Identifier("QUA0000002"), inputDto.Name);

    _mockQualificationRepo.Setup(r => r.GetLastQualificationIdAsync())
        .ReturnsAsync(new Identifier("QUA0000001"));
    _mockQualificationRepo.Setup(r => r.ExistsByNameAsync(inputDto.Name))
        .ReturnsAsync(false);
    _mockQualificationFactory.Setup(f => f.Create(It.Is<Identifier>(id => id.Value == "QUA0000002"), inputDto.Name))
        .Returns(realQualification);

    // Act
    var resultDto = await _service.CreateQualificationAsync(inputDto);

    // Assert
    Assert.NotNull(resultDto);
    Assert.Equal("QUA0000002", resultDto.Code);
    Assert.Equal("Marine Engineering", resultDto.Name);
    _mockQualificationRepo.Verify(r => r.AddAsync(realQualification), Times.Once);
    _mockUnitOfWork.Verify(u => u.CompleteAsync(), Times.Once);
}
```

**Test 9:** Check that CreateQualificationAsync throws exception when name already exists.
```csharp
[Fact]
public async Task CreateQualificationAsync_WithExistingName_ShouldThrowArgumentException()
{
    // Arrange
    var inputDto = new NameQualificationDTO { Name = "Existing Qualification" };
    _mockQualificationRepo.Setup(r => r.ExistsByNameAsync(inputDto.Name)).ReturnsAsync(true);

    // Act & Assert
    var ex = await Assert.ThrowsAsync<ArgumentException>(() => _service.CreateQualificationAsync(inputDto));
    Assert.Contains("already exists", ex.Message);
}
```

**Test 10:** Check that UpdateQualificationAsync updates successfully.
```csharp
[Fact]
public async Task UpdateQualificationAsync_WithValidData_ShouldReturnDTO()
{
    // Arrange
    string code = "QUA0000001";
    var inputDto = new NameQualificationDTO { Name = "Updated Marine Engineering" };
    var qualification = new Qualification(new Identifier(code), "Marine Engineering");

    _mockQualificationRepo.Setup(r => r.GetByCodeAsync(It.IsAny<Identifier>())).ReturnsAsync(qualification);
    _mockQualificationRepo.Setup(r => r.ExistsByNameAsync(inputDto.Name)).ReturnsAsync(false);

    // Act
    var resultDto = await _service.UpdateQualificationAsync(code, inputDto);

    // Assert
    Assert.NotNull(resultDto);
    Assert.Equal("Updated Marine Engineering", resultDto.Name);
    _mockQualificationRepo.Verify(r => r.Update(qualification), Times.Once);
    _mockUnitOfWork.Verify(u => u.CompleteAsync(), Times.Once);
}
```

**Test 11:** Check that UpdateQualificationAsync returns null when not found.
```csharp
[Fact]
public async Task UpdateQualificationAsync_WhenNotFound_ShouldReturnNull()
{
    // Arrange
    var inputDto = new NameQualificationDTO { Name = "Updated" };
    _mockQualificationRepo.Setup(r => r.GetByCodeAsync(It.IsAny<Identifier>())).ReturnsAsync((Qualification?)null);

    // Act
    var result = await _service.UpdateQualificationAsync("QUA9999999", inputDto);

    // Assert
    Assert.Null(result);
}
```

### Controller Tests (QualificationControllerTests.cs)

**Test 12:** Check that CreateQualification returns Created (201) with valid DTO.
```csharp
[Fact]
public async Task CreateQualification_WithValidDTO_ShouldReturnCreated()
{
    // Arrange
    var inputDto = new NameQualificationDTO { Name = "Marine Engineering" };
    var resultDto = new QualificationDTO { Code = "QUA0000001", Name = "Marine Engineering" };

    _mockService.Setup(s => s.CreateQualificationAsync(It.IsAny<NameQualificationDTO>())).ReturnsAsync(resultDto);

    // Act
    var actionResult = await _controller.CreateQualification(inputDto);

    // Assert
    var result = Assert.IsType<CreatedResult>(actionResult);
    Assert.Equal(resultDto.Code, ((QualificationDTO?)result.Value)?.Code);
}
```

**Test 13:** Check that CreateQualification returns BadRequest when payload is null.
```csharp
[Fact]
public async Task CreateQualification_WithNullPayload_ShouldReturnBadRequest()
{
    // Act
    var actionResult = await _controller.CreateQualification(null!);

    // Assert
    var result = Assert.IsType<BadRequestObjectResult>(actionResult);
    Assert.Equal("The Qualification payload is required.", result.Value);
}
```

**Test 14:** Check that UpdateQualification returns Ok when successful.
```csharp
[Fact]
public async Task UpdateQualification_WithValidDTO_ShouldReturnOk()
{
    // Arrange
    string code = "QUA0000001";
    var inputDto = new NameQualificationDTO { Name = "Updated Name" };
    var resultDto = new QualificationDTO { Code = code, Name = "Updated Name" };

    _mockService.Setup(s => s.UpdateQualificationAsync(code, inputDto)).ReturnsAsync(resultDto);

    // Act
    var actionResult = await _controller.UpdateQualification(code, inputDto);

    // Assert
    var result = Assert.IsType<OkObjectResult>(actionResult);
    Assert.Equal(resultDto.Code, ((QualificationDTO?)result.Value)?.Code);
}
```

**Test 15:** Check that DeleteQualification returns NotFound when not found.
```csharp
[Fact]
public async Task DeleteQualification_WhenNotFound_ShouldReturnNotFound()
{
    // Arrange
    string code = "QUA9999999";
    _mockService.Setup(s => s.DeleteQualificationAsync(code)).ReturnsAsync(false);

    // Act
    var actionResult = await _controller.DeleteQualification(code);

    // Assert
    var result = Assert.IsType<NotFoundObjectResult>(actionResult);
    Assert.Contains(code, result.Value.ToString());
}
```

### System (API Integration) Tests (QualificationApiIntegrationTests.cs)

**Test 16:** Check complete E2E flow: POST → GET → PUT → DELETE.
```csharp
[Fact]
public async Task Post_Get_Put_Delete_Qualification_E2E_Flow()
{
    // --- 1. POST (Create) ---
    var createDto = new NameQualificationDTO { Name = "Marine Engineering" };
    var postResponse = await _client.PostAsJsonAsync("/api/Qualification", createDto);
    Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode);
    var created = await postResponse.Content.ReadFromJsonAsync<QualificationDTO>();
    Assert.StartsWith("QUA", created.Code);

    // --- 2. GET ---
    var getResponse = await _client.GetAsync($"/api/Qualification?code={created.Code}");
    Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
    var fetched = await getResponse.Content.ReadFromJsonAsync<List<QualificationDTO>>();
    Assert.Single(fetched);

    // --- 3. PUT ---
    var updateDto = new NameQualificationDTO { Name = "Advanced Marine Engineering" };
    var putResponse = await _client.PutAsJsonAsync($"/api/Qualification/{created.Code}", updateDto);
    Assert.Equal(HttpStatusCode.OK, putResponse.StatusCode);
    var updated = await putResponse.Content.ReadFromJsonAsync<QualificationDTO>();
    Assert.Equal("Advanced Marine Engineering", updated.Name);

    // --- 4. DELETE ---
    var deleteResponse = await _client.DeleteAsync($"/api/Qualification/{created.Code}");
    Assert.Equal(HttpStatusCode.NoContent, deleteResponse.StatusCode);
}
```

**Test 17:** Check that POST returns BadRequest for duplicate name.
```csharp
[Fact]
public async Task PostQualification_WithDuplicateName_ShouldReturnBadRequest()
{
    var dto = new NameQualificationDTO { Name = "Port Operations" };
    await _client.PostAsJsonAsync("/api/Qualification", dto);
    var duplicate = await _client.PostAsJsonAsync("/api/Qualification", dto);
    Assert.Equal(HttpStatusCode.BadRequest, duplicate.StatusCode);
}
```

**Test 18:** Check that GET returns OK and list of qualifications.
```csharp
[Fact]
public async Task GetQualifications_ShouldReturnAll()
{
    await _client.PostAsJsonAsync("/api/Qualification", new NameQualificationDTO { Name = "Safety Training" });
    var response = await _client.GetAsync("/api/Qualification");
    Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    var list = await response.Content.ReadFromJsonAsync<List<QualificationDTO>>();
    Assert.NotEmpty(list);
}
```

---

## 2. Construction (Implementation)

### Domain Layer (Qualification.cs)

Represents the Aggregate Root for managing qualifications. Ensures strong invariants.
```csharp
namespace Domain.Model.Qualification;

public class Qualification : IQualification
{
    [Key]
    public Identifier Code { get; private set; }
    public string Name { get; private set; }

    private Qualification() {}

    public Qualification(Identifier code, string name)
    {
        Validate(code, name);
        Code = code;
        Name = name.Trim();
    }

    private void Validate(Identifier code, string name)
    {
        if (code == null || string.IsNullOrWhiteSpace(code.Value))
            throw new ArgumentException("Code cannot be empty.");
        if (code.Value.Length > 15)
            throw new ArgumentException("Code cannot exceed 15 characters.");
        ValidateName(name);
    }

    private void ValidateName(string name)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Name cannot be empty.");
        if (name.Length < 2 || name.Length > 150)
            throw new ArgumentException("Name must be between 2 and 150 characters.");
        if (name.Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries).Length < 2)
            throw new ArgumentException("Name must contain at least two words.");
    }
}
```

---

## 3. Integration and Demo

- New API endpoints are available under `/api/Qualification`
- CRUD operations are supported: **POST**, **PUT**, **GET**, and **DELETE**
- Validation errors are propagated from the Domain layer to the API as `400 BadRequest`
- Qualification IDs follow the pattern `"QUA"` + sequential numbers (e.g., `QUA0000001`, `QUA0000002`)

---

## 4. Observations

Implementation adheres to **DDD** and **Onion Architecture**, maintaining strict separation of layers:

- **Domain**: business logic and validation
- **Application**: orchestration, transaction control
- **Infrastructure**: data mapping and persistence
- **Interface**: HTTP controllers and API routes

### Key patterns:

- **Repository & Unit of Work** to abstract persistence
- **DTOs** to isolate Domain from API
- **Factory** ensures valid entity creation

### Domain Rules:

- All domain rules (validation, naming, trimming) are centralized in the `Qualification` aggregate
- Qualification codes must use the `"QUA"` prefix and contain a valid format (`LLLNNNNNNN`)
- Full integration tests validate end-to-end consistency
