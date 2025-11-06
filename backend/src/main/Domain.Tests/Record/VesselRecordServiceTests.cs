using Application.DTO.Vessel;
using DataModel.UnitOfWork;
using Domain.Factory.Vessel;
using Domain.IRepository.Vessel;

namespace Domain.Tests.StorageAreaTests.Record;

using Application.Services.Vessel;
using Domain.Model.Vessel;
using Moq;
using Xunit;

public class VesselRecordServiceTests
{
    private readonly Mock<IUnitOfWork> _mockUnitOfWork;
    private readonly Mock<IVesselRecordRepository> _mockVesselRecordRepo;
    private readonly Mock<IVesselTypeRepository> _mockVesselTypeRepo;
    private readonly Mock<IVesselRecordFactory> _mockVesselRecordFactory;
    private readonly VesselRecordService _service;

    public VesselRecordServiceTests()
    {
        _mockUnitOfWork = new Mock<IUnitOfWork>();
        _mockVesselRecordRepo = new Mock<IVesselRecordRepository>();
        _mockVesselTypeRepo = new Mock<IVesselTypeRepository>();
        _mockVesselRecordFactory = new Mock<IVesselRecordFactory>();

        _mockUnitOfWork.Setup(uow => uow.VesselRecordRepository).Returns(_mockVesselRecordRepo.Object);
        
        _service = new VesselRecordService(_mockUnitOfWork.Object, _mockVesselRecordFactory.Object, _mockVesselTypeRepo.Object);
    }

    [Fact]
    public async Task CreateVesselRecordAsync_WhenIMOAlreadyExists_ShouldReturnNullAndAddError()
    {
        // Arrange
        var dto = new VesselRecordDTO { IMO = "IMO4734166" };
        var errorMessages = new List<string>();
        _mockVesselRecordRepo.Setup(repo => repo.VesselRecordExists(new IMO(dto.IMO)));

        // Act
        var result = await _service.CreateVesselRecordAsync(dto, errorMessages);

        // Assert
        Assert.Null(result);
        Assert.NotEmpty(errorMessages);
        _mockVesselRecordRepo.Verify(repo => repo.Add(It.IsAny<VesselRecord>()), Times.Never);
    }

    [Fact]
    public async Task SearchVesselRecordByIMO_WithValidIMO_ShouldReturnMatchingRecords()
    {
        // Arrange
        string imoFilter = "123";
        var vesselType = new VesselType("Container Ship", "Desc", 100, 10, 10, 10);
        var expectedRecords = new List<VesselRecord> { 
            new VesselRecord("IMO4734166", "Vessel", "Operator", vesselType),
            new VesselRecord("IMO4734178", "Vessel", "Operator", vesselType)
        };
        _mockVesselRecordRepo.Setup(repo => repo.SearchVesselRecordsByIMO(imoFilter)).ReturnsAsync(expectedRecords);

        // Act
        var result = await _service.SearchVesselRecordsByIMO(imoFilter);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(2, result.Count());
    }
}