using Application.DTO.Dock;
using Application.Services.Dock;
using DataModel.UnitOfWork;
using Domain.Factory.Dock;
using Domain.IRepository.Dock;
using Domain.IRepository.Vessel;
using Domain.Model.Dock;
using Domain.Model.Shared;
using Domain.Model.Vessel;
using Microsoft.Extensions.Logging;
using Moq;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Application.Tests.Dock
{
    public class DockServiceTests
    {
        // Mocks
        private readonly Mock<IUnitOfWork> _mockUnitOfWork;
        private readonly Mock<IDockRepository> _mockDockRepo;
        private readonly Mock<IVesselTypeRepository> _mockVesselTypeRepo;
        private readonly Mock<IDockFactory> _mockDockFactory;
        private readonly Mock<ILogger<DockService>> _mockLogger;

        // System Under Test
        private readonly DockService _service;
        private readonly VesselType _realVesselType;

        public DockServiceTests()
        {
            _mockUnitOfWork = new Mock<IUnitOfWork>();
            _mockDockRepo = new Mock<IDockRepository>();
            _mockVesselTypeRepo = new Mock<IVesselTypeRepository>();
            _mockDockFactory = new Mock<IDockFactory>();
            _mockLogger = new Mock<ILogger<DockService>>();

            // Configure UnitOfWork to return mocked repositories
            _mockUnitOfWork.Setup(uow => uow.DockRepository).Returns(_mockDockRepo.Object);
            _mockUnitOfWork.Setup(uow => uow.VesselTypeRepository).Returns(_mockVesselTypeRepo.Object);

            // SUT
            _service = new DockService(_mockUnitOfWork.Object, _mockDockFactory.Object, _mockLogger.Object);
            _realVesselType = new VesselType("ContainerShip", "Mocked Desc", 100, 10, 10, 10);
        }

        // Test for CreateDockAsync (Happy Path)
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

            // Create a real Dock object that the factory will return
            var realDock = new Domain.Model.Dock.Dock(
                new Identifier("DCK0000002"),
                new Location(inputDto.Location),
                inputDto.Name,
                inputDto.Length,
                inputDto.Depth,
                inputDto.MaxDraft,
                new List<IVesselType> { _realVesselType }
            );

            // Configure repository to return the last ID
            _mockDockRepo.Setup(repo => repo.GetLastDockIdValueAsync()).ReturnsAsync("DCK0000001");

            // Configure repository to find the VesselType
            _mockVesselTypeRepo.Setup(repo => repo.GetByNameAsync("ContainerShip")).ReturnsAsync(_realVesselType);

            // Configure factory to return the REAL Dock object
            _mockDockFactory.Setup(f => f.NewDock(
                "DCK0000002", // The expected next ID
                inputDto.Location,
                inputDto.Name,
                inputDto.Length,
                inputDto.Depth,
                inputDto.MaxDraft,
                It.Is<ICollection<IVesselType>>(list => list.Contains(_realVesselType))
            )).Returns(realDock); // Returns the real object, not a mock

            // Act
            var resultDto = await _service.CreateDockAsync(inputDto, errorMessages);

            // Assert
            Assert.NotNull(resultDto);
            Assert.Empty(errorMessages);
            Assert.Equal("DCK0000002", resultDto.Id); // ID from the real object
            Assert.Equal("New Dock", resultDto.Name); // Name from the real object

            // Verify that the repository was called to add
            _mockDockRepo.Verify(repo => repo.Add(realDock), Times.Once);
            // Verify that the transaction was saved
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Once);
        }

        // Test for CreateDockAsync (Failure: VesselType not found)
        [Fact]
        public async Task CreateDockAsync_WithInvalidVesselTypeName_ShouldReturnNullAndAddError()
        {
            // Arrange
            var inputDto = new DockInputDTO
            {
                Name = "New Dock",
                AllowedVesselTypeNames = new List<string> { "GhostShip" } // Type doesn't exist
            };
            var errorMessages = new List<string>();

            // Configure repository NOT to find the VesselType
            _mockVesselTypeRepo.Setup(repo => repo.GetByNameAsync("GhostShip")).ReturnsAsync((VesselType?)null);

            // Act
            var resultDto = await _service.CreateDockAsync(inputDto, errorMessages);

            // Assert
            Assert.Null(resultDto);
            Assert.NotEmpty(errorMessages);
            Assert.Contains("VesselType with name 'GhostShip' not found.", errorMessages.First());

            // Verify that Add and CompleteAsync were NEVER called
            _mockDockRepo.Verify(repo => repo.Add(It.IsAny<Domain.Model.Dock.Dock>()), Times.Never);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Never);
        }

        // Test for UpdateDockAsync (Failure: Dock not found)
        [Fact]
        public async Task UpdateDockAsync_WhenDockNotFound_ShouldReturnNullAndAddError()
        {
            // Arrange
            var inputDto = new DockInputDTO { Name = "Updated Name" };
            string nonExistentId = "DCK9999999";
            var errorMessages = new List<string>();

            // Configure repository to return 'null' (not found)
            _mockDockRepo.Setup(repo => repo.GetByIdAsync(It.Is<Identifier>(id => id.Value == nonExistentId)))
                .ReturnsAsync((Domain.Model.Dock.Dock?)null);

            // Act
            var resultDto = await _service.UpdateDockAsync(nonExistentId, inputDto, errorMessages);

            // Assert
            Assert.Null(resultDto);
            Assert.NotEmpty(errorMessages);
            Assert.Contains($"Dock with ID '{nonExistentId}' not found.", errorMessages.First());
        }

        // Test for GetByIdAsync (Failure: Invalid ID format)
        [Fact]
        public async Task GetByIdAsync_WithInvalidIdFormat_ShouldReturnNull()
        {
            // Arrange
            string invalidId = "INVALID-ID";

            // Act
            var resultDto = await _service.GetByIdAsync(invalidId);

            // Assert
            // The service catches the exception from the Identifier constructor and returns null
            Assert.Null(resultDto);
        }
    }
}