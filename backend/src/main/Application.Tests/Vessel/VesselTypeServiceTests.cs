using Application.DTO.Vessel;
using Application.Services.Vessel;
using DataModel.UnitOfWork;
using Domain.Factory.Vessel;
using Domain.IRepository.Vessel;
using Domain.Model.Vessel;
using Moq; // Using Moq for mocking dependencies
using System.Collections.Generic;
using System.Threading.Tasks;
using Xunit;

namespace Application.Tests.Vessel
{
    public class VesselTypeServiceTests
    {
        // Mocks for the dependencies
        private readonly Mock<IUnitOfWork> _mockUnitOfWork;
        private readonly Mock<IVesselTypeRepository> _mockVesselTypeRepo;
        private readonly Mock<IVesselTypeFactory> _mockVesselTypeFactory;
        // The System Under Test (SUT)
        private readonly VesselTypeService _service;

        // Constructor runs before each test to set up mocks
        public VesselTypeServiceTests()
        {
            _mockUnitOfWork = new Mock<IUnitOfWork>();
            _mockVesselTypeRepo = new Mock<IVesselTypeRepository>();
            _mockVesselTypeFactory = new Mock<IVesselTypeFactory>();

            // Setup the UnitOfWork mock to return our mocked repository
            _mockUnitOfWork.Setup(uow => uow.VesselTypeRepository).Returns(_mockVesselTypeRepo.Object);

            // Instantiate the service (SUT) with the mocked dependencies
            _service = new VesselTypeService(_mockUnitOfWork.Object, _mockVesselTypeFactory.Object);
        }

        // Test case for successful creation
        [Fact]
        public async Task CreateVesselTypeAsync_WithValidDTO_ShouldReturnDTO()
        {
            var dto = new VesselTypeDTO { Name = "Bulk Carrier", Description = "Desc", Capacity = 1000, MaxRows = 10, MaxBays = 10, MaxTier = 10 };
            var vesselType = new VesselType(dto.Name, dto.Description, dto.Capacity, dto.MaxRows, dto.MaxBays, dto.MaxTier);
            var errorMessages = new List<string>();

            // Setup the mock repository to return 'false' (it does not exist)
            _mockVesselTypeRepo.Setup(repo => repo.VesselTypeExistsAsync(dto.Name)).ReturnsAsync(false);
            
            // Setup the mock factory to return the domain entity
            _mockVesselTypeFactory.Setup(f => f.NewVesselType(dto.Name, dto.Description, dto.Capacity, dto.MaxRows, dto.MaxBays, dto.MaxTier))
                .Returns(vesselType);

            // Act
            var result = await _service.CreateVesselTypeAsync(dto, errorMessages);

            // Assert
            // Verify the DTO was returned and no errors were added
            Assert.NotNull(result);
            Assert.Equal(dto.Name, result.Name);
            Assert.Empty(errorMessages);
            
            // Verify that the repository's Add method was called once
            _mockVesselTypeRepo.Verify(repo => repo.Add(It.IsAny<VesselType>()), Times.Once);
            // Verify that the UnitOfWork's CompleteAsync (Save) was called once
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Once);
        }

        // Test case for attempting to create a duplicate
        [Fact]
        public async Task CreateVesselTypeAsync_WhenNameAlreadyExists_ShouldReturnNullAndAddError()
        {
            // Arrange
            var dto = new VesselTypeDTO { Name = "Existing Ship" };
            var errorMessages = new List<string>();

            // Setup the mock repository to return 'true'
            _mockVesselTypeRepo.Setup(repo => repo.VesselTypeExistsAsync(dto.Name)).ReturnsAsync(true);

            // Act
            var result = await _service.CreateVesselTypeAsync(dto, errorMessages);

            // Assert
            // Verify the service returned null
            Assert.Null(result);
            // Verify that an error message was added
            Assert.NotEmpty(errorMessages);
            Assert.Contains($"A VesselType with the name '{dto.Name}' already exists.", errorMessages);
            
            // Verify that Add and CompleteAsync were NEVER called
            _mockVesselTypeRepo.Verify(repo => repo.Add(It.IsAny<VesselType>()), Times.Never);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Never);
        }

        // Test case for updating an entity that doesn't exist
        [Fact]
        public async Task UpdateVesselTypeAsync_WhenVesselTypeNotFound_ShouldReturnNullAndAddError()
        {
            // Arrange
            var updateDto = new UpdateVesselTypeDTO { Description = "New Desc", Capacity = 1, MaxRows = 1, MaxBays = 1, MaxTier = 1 };
            string nonExistentName = "Ghost Ship";
            var errorMessages = new List<string>();

            // Setup the mock repository to return 'null' (not found) when trying to get it
            _mockVesselTypeRepo.Setup(repo => repo.GetByNameAsync(nonExistentName)).ReturnsAsync((VesselType)null);

            // Act
            var result = await _service.UpdateVesselTypeAsync(nonExistentName, updateDto, errorMessages);

            // Assert
            // Verify the service returned null
            Assert.Null(result);
            // Verify that an error message was added
            Assert.NotEmpty(errorMessages);
            Assert.Contains($"VesselType '{nonExistentName}' not found.", errorMessages);
        }
    }
}