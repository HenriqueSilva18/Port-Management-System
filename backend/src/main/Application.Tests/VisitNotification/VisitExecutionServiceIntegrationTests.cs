using Application.DTO.VisitNotification;
using Application.Services.VisitNotification;
using DataModel.UnitOfWork;
using Domain.Factory.VisitNotification;
using Domain.IRepository.VisitNotification;
using Domain.Model.VisitNotification;
using Domain.Model.Shared;
using Domain.Model.Vessel;
using Domain.Model.CargoManifest;
using Moq;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Application.Tests.VisitNotification
{
    /// <summary>
    /// Testes Funcionais de Caixa Opaca com SUT = Agregado e 2+ Camadas
    /// User Story 4.1.7: Create VVE when vessel arrives at port
    /// Testa a integração entre Service, Factory, Repository e Domain
    /// </summary>
    public class VisitExecutionServiceIntegrationTests
    {
        #region Setup

        private readonly Mock<IUnitOfWork> _mockUnitOfWork;
        private readonly Mock<IVisitExecutionRepository> _mockVisitExecutionRepo;
        private readonly Mock<INotificationRepository> _mockNotificationRepo;
        private readonly Mock<IVisitExecutionFactory> _mockVisitExecutionFactory;
        private readonly VisitExecutionService _service;

        public VisitExecutionServiceIntegrationTests()
        {
            _mockUnitOfWork = new Mock<IUnitOfWork>();
            _mockVisitExecutionRepo = new Mock<IVisitExecutionRepository>();
            _mockNotificationRepo = new Mock<INotificationRepository>();
            _mockVisitExecutionFactory = new Mock<IVisitExecutionFactory>();

            _mockUnitOfWork.Setup(uow => uow.VisitExecutionRepository).Returns(_mockVisitExecutionRepo.Object);
            _mockUnitOfWork.Setup(uow => uow.NotificationRepository).Returns(_mockNotificationRepo.Object);

            _service = new VisitExecutionService(
                _mockUnitOfWork.Object,
                _mockVisitExecutionFactory.Object
            );
        }

        #endregion

        #region Helper Methods

        private Notification CreateMockApprovedNotification(string id, string vesselIMO)
        {
            var notification = new Notification(
                new Identifier(id),
                new CitizenId("123456789"),
                new Identifier("ORG0000001"),
                new IMO(vesselIMO),
                1000,
                "Test requirements",
                DateTime.UtcNow.AddDays(1),
                DateTime.UtcNow.AddDays(3),
                CargoType.CONSUMER_GOODS,
                new CrewInformation("Captain Test", 20, new List<SafetyOfficer>())
            );
            typeof(Notification).GetProperty("Status")?.SetValue(notification, NotificationStatus.APPROVED);
            return notification;
        }

        private Notification CreateMockNotificationWithStatus(string id, NotificationStatus status)
        {
            var notification = new Notification(
                new Identifier(id),
                new CitizenId("123456789"),
                new Identifier("ORG0000001"),
                new IMO("IMO1234567"),
                1000,
                "Test requirements",
                DateTime.UtcNow.AddDays(1),
                DateTime.UtcNow.AddDays(3),
                CargoType.CONSUMER_GOODS,
                new CrewInformation("Captain Test", 20, new List<SafetyOfficer>())
            );
            typeof(Notification).GetProperty("Status")?.SetValue(notification, status);
            return notification;
        }

        private VisitExecution CreateMockVisitExecution(string id, string notificationId, string vesselIMO, DateTime actualArrivalTime, string creatorId)
        {
            return new VisitExecution(
                new Identifier(id),
                new Identifier(notificationId),
                new IMO(vesselIMO),
                actualArrivalTime,
                new CitizenId(creatorId)
            );
        }

        #endregion

        #region CreateVisitExecutionAsync - Integration Tests (Service + Factory + Repository)

        /// <summary>
        /// Test: Full flow - Service creates VVE using Factory and persists via Repository
        /// AC: The REST API must allow creating a new VVE referencing an existing VVN
        /// </summary>
        [Fact]
        public async Task CreateVisitExecutionAsync_FullFlow_ShouldIntegrateAllLayers()
        {
            // Arrange
            var notificationId = "VNF0000001";
            var vesselIMO = "IMO1234567";
            var actualArrivalTime = DateTime.UtcNow;
            var creatorId = "123456789";
            var expectedVveId = "VVE0000001";

            var inputDTO = new VisitExecutionInputDTO
            {
                NotificationId = notificationId,
                ActualArrivalTime = actualArrivalTime,
                CreatorId = creatorId
            };

            var mockNotification = CreateMockApprovedNotification(notificationId, vesselIMO);
            var mockVisitExecution = CreateMockVisitExecution(expectedVveId, notificationId, vesselIMO, actualArrivalTime, creatorId);

            // Setup mocks for full integration
            _mockNotificationRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(mockNotification);

            _mockVisitExecutionRepo.Setup(repo => repo.GetLastVisitExecutionIdAsync())
                .ReturnsAsync((Identifier?)null);

            _mockVisitExecutionFactory.Setup(factory => factory.NewVisitExecution(
                    It.Is<string>(s => s.StartsWith("VVE")),
                    It.Is<string>(s => s == notificationId),
                    It.Is<string>(s => s == vesselIMO),
                    It.IsAny<DateTime>(),
                    It.Is<string>(s => s == creatorId)))
                .Returns(mockVisitExecution);

            _mockVisitExecutionRepo.Setup(repo => repo.Add(It.IsAny<VisitExecution>()))
                .ReturnsAsync(mockVisitExecution);

            _mockUnitOfWork.Setup(uow => uow.CompleteAsync())
                .ReturnsAsync(1);

            var errorMessages = new List<string>();

            // Act
            var result = await _service.CreateVisitExecutionAsync(inputDTO, errorMessages);

            // Assert - Verify all layers were called
            _mockNotificationRepo.Verify(repo => repo.GetByIdAsync(It.IsAny<Identifier>()), Times.Once);
            _mockVisitExecutionRepo.Verify(repo => repo.GetLastVisitExecutionIdAsync(), Times.Once);
            _mockVisitExecutionFactory.Verify(factory => factory.NewVisitExecution(
                It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<DateTime>(), It.IsAny<string>()), Times.Once);
            _mockVisitExecutionRepo.Verify(repo => repo.Add(It.IsAny<VisitExecution>()), Times.Once);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Once);

            Assert.NotNull(result);
            Assert.Equal(expectedVveId, result.Id);
            Assert.Equal(VisitExecutionStatus.IN_PROGRESS, result.Status);
            Assert.Empty(errorMessages);
        }

        /// <summary>
        /// Test: VVE ID auto-generation with sequential pattern
        /// AC: An automatic VVE identifier must be assigned, whose pattern is like VVN IDs
        /// </summary>
        [Fact]
        public async Task CreateVisitExecutionAsync_WithExistingVVEs_ShouldGenerateSequentialId()
        {
            // Arrange
            var notificationId = "VNF0000001";
            var vesselIMO = "IMO1234567";
            var actualArrivalTime = DateTime.UtcNow;
            var creatorId = "123456789";
            var lastVveId = new Identifier("VVE0000005");
            var expectedNewVveId = "VVE0000006";

            var inputDTO = new VisitExecutionInputDTO
            {
                NotificationId = notificationId,
                ActualArrivalTime = actualArrivalTime,
                CreatorId = creatorId
            };

            var mockNotification = CreateMockApprovedNotification(notificationId, vesselIMO);
            var mockVisitExecution = CreateMockVisitExecution(expectedNewVveId, notificationId, vesselIMO, actualArrivalTime, creatorId);

            _mockNotificationRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(mockNotification);

            _mockVisitExecutionRepo.Setup(repo => repo.GetLastVisitExecutionIdAsync())
                .ReturnsAsync(lastVveId);

            _mockVisitExecutionFactory.Setup(factory => factory.NewVisitExecution(
                    It.Is<string>(s => s == expectedNewVveId),
                    It.IsAny<string>(),
                    It.IsAny<string>(),
                    It.IsAny<DateTime>(),
                    It.IsAny<string>()))
                .Returns(mockVisitExecution);

            _mockVisitExecutionRepo.Setup(repo => repo.Add(It.IsAny<VisitExecution>()))
                .ReturnsAsync(mockVisitExecution);

            _mockUnitOfWork.Setup(uow => uow.CompleteAsync())
                .ReturnsAsync(1);

            var errorMessages = new List<string>();

            // Act
            var result = await _service.CreateVisitExecutionAsync(inputDTO, errorMessages);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(expectedNewVveId, result.Id);
            _mockVisitExecutionFactory.Verify(factory => factory.NewVisitExecution(
                expectedNewVveId, It.IsAny<string>(), It.IsAny<string>(), It.IsAny<DateTime>(), It.IsAny<string>()), Times.Once);
        }

        /// <summary>
        /// Test: VVE inherits vessel IMO from notification
        /// AC: Recorded fields must include vessel identifier
        /// </summary>
        [Fact]
        public async Task CreateVisitExecutionAsync_ShouldInheritVesselIMOFromNotification()
        {
            // Arrange
            var notificationId = "VNF0000001";
            var vesselIMO = "IMO9074729";
            var actualArrivalTime = DateTime.UtcNow;
            var creatorId = "123456789";

            var inputDTO = new VisitExecutionInputDTO
            {
                NotificationId = notificationId,
                ActualArrivalTime = actualArrivalTime,
                CreatorId = creatorId
            };

            var mockNotification = CreateMockApprovedNotification(notificationId, vesselIMO);
            var mockVisitExecution = CreateMockVisitExecution("VVE0000001", notificationId, vesselIMO, actualArrivalTime, creatorId);

            _mockNotificationRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(mockNotification);

            _mockVisitExecutionRepo.Setup(repo => repo.GetLastVisitExecutionIdAsync())
                .ReturnsAsync((Identifier?)null);

            _mockVisitExecutionFactory.Setup(factory => factory.NewVisitExecution(
                    It.IsAny<string>(),
                    It.IsAny<string>(),
                    It.Is<string>(s => s == vesselIMO),
                    It.IsAny<DateTime>(),
                    It.IsAny<string>()))
                .Returns(mockVisitExecution);

            _mockVisitExecutionRepo.Setup(repo => repo.Add(It.IsAny<VisitExecution>()))
                .ReturnsAsync(mockVisitExecution);

            _mockUnitOfWork.Setup(uow => uow.CompleteAsync())
                .ReturnsAsync(1);

            var errorMessages = new List<string>();

            // Act
            var result = await _service.CreateVisitExecutionAsync(inputDTO, errorMessages);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(vesselIMO, result.VesselIMO);
            _mockVisitExecutionFactory.Verify(factory => factory.NewVisitExecution(
                It.IsAny<string>(), It.IsAny<string>(), vesselIMO, It.IsAny<DateTime>(), It.IsAny<string>()), Times.Once);
        }

        #endregion

        #region Notification Status Validation Tests

        /// <summary>
        /// Test: Cannot create VVE for SUBMITTED notification
        /// AC: Notification must be APPROVED to create a Visit Execution
        /// </summary>
        [Fact]
        public async Task CreateVisitExecutionAsync_WithSubmittedNotification_ShouldReturnNullWithError()
        {
            // Arrange
            var inputDTO = new VisitExecutionInputDTO
            {
                NotificationId = "VNF0000001",
                ActualArrivalTime = DateTime.UtcNow,
                CreatorId = "123456789"
            };

            var mockNotification = CreateMockNotificationWithStatus("VNF0000001", NotificationStatus.SUBMITTED);

            _mockNotificationRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(mockNotification);

            var errorMessages = new List<string>();

            // Act
            var result = await _service.CreateVisitExecutionAsync(inputDTO, errorMessages);

            // Assert
            Assert.Null(result);
            Assert.Contains(errorMessages, msg => msg.Contains("must be APPROVED"));
            _mockVisitExecutionRepo.Verify(repo => repo.Add(It.IsAny<VisitExecution>()), Times.Never);
        }

        /// <summary>
        /// Test: Cannot create VVE for IN_PROGRESS notification
        /// </summary>
        [Fact]
        public async Task CreateVisitExecutionAsync_WithInProgressNotification_ShouldReturnNullWithError()
        {
            // Arrange
            var inputDTO = new VisitExecutionInputDTO
            {
                NotificationId = "VNF0000001",
                ActualArrivalTime = DateTime.UtcNow,
                CreatorId = "123456789"
            };

            var mockNotification = CreateMockNotificationWithStatus("VNF0000001", NotificationStatus.IN_PROGRESS);

            _mockNotificationRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(mockNotification);

            var errorMessages = new List<string>();

            // Act
            var result = await _service.CreateVisitExecutionAsync(inputDTO, errorMessages);

            // Assert
            Assert.Null(result);
            Assert.Contains(errorMessages, msg => msg.Contains("must be APPROVED"));
        }

        /// <summary>
        /// Test: Cannot create VVE for REJECTED notification
        /// </summary>
        [Fact]
        public async Task CreateVisitExecutionAsync_WithRejectedNotification_ShouldReturnNullWithError()
        {
            // Arrange
            var inputDTO = new VisitExecutionInputDTO
            {
                NotificationId = "VNF0000001",
                ActualArrivalTime = DateTime.UtcNow,
                CreatorId = "123456789"
            };

            var mockNotification = CreateMockNotificationWithStatus("VNF0000001", NotificationStatus.REJECTED);

            _mockNotificationRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(mockNotification);

            var errorMessages = new List<string>();

            // Act
            var result = await _service.CreateVisitExecutionAsync(inputDTO, errorMessages);

            // Assert
            Assert.Null(result);
            Assert.Contains(errorMessages, msg => msg.Contains("must be APPROVED"));
        }

        /// <summary>
        /// Test: Cannot create VVE for WITHDRAWN notification
        /// </summary>
        [Fact]
        public async Task CreateVisitExecutionAsync_WithWithdrawnNotification_ShouldReturnNullWithError()
        {
            // Arrange
            var inputDTO = new VisitExecutionInputDTO
            {
                NotificationId = "VNF0000001",
                ActualArrivalTime = DateTime.UtcNow,
                CreatorId = "123456789"
            };

            var mockNotification = CreateMockNotificationWithStatus("VNF0000001", NotificationStatus.WITHDRAWN);

            _mockNotificationRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(mockNotification);

            var errorMessages = new List<string>();

            // Act
            var result = await _service.CreateVisitExecutionAsync(inputDTO, errorMessages);

            // Assert
            Assert.Null(result);
            Assert.Contains(errorMessages, msg => msg.Contains("must be APPROVED"));
        }

        #endregion

        #region GetByIdAsync - Integration Tests

        /// <summary>
        /// Test: Get VVE by ID - Full flow through Service and Repository
        /// </summary>
        [Fact]
        public async Task GetByIdAsync_WithValidId_ShouldReturnDTOFromRepository()
        {
            // Arrange
            var executionId = "VVE0000001";
            var mockExecution = CreateMockVisitExecution(executionId, "VNF0000001", "IMO1234567", DateTime.UtcNow, "123456789");

            _mockVisitExecutionRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(mockExecution);

            // Act
            var result = await _service.GetByIdAsync(executionId);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(executionId, result.Id);
            _mockVisitExecutionRepo.Verify(repo => repo.GetByIdAsync(It.Is<Identifier>(id => id.Value == executionId)), Times.Once);
        }

        /// <summary>
        /// Test: Get VVE by ID - Not found
        /// </summary>
        [Fact]
        public async Task GetByIdAsync_WithNonExistentId_ShouldReturnNull()
        {
            // Arrange
            var executionId = "VVE9999999";

            _mockVisitExecutionRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync((VisitExecution?)null);

            // Act
            var result = await _service.GetByIdAsync(executionId);

            // Assert
            Assert.Null(result);
        }

        #endregion

        #region GetAllAsync - Integration Tests

        /// <summary>
        /// Test: Get all VVEs - Full flow through Service and Repository
        /// </summary>
        [Fact]
        public async Task GetAllAsync_ShouldReturnAllExecutionsFromRepository()
        {
            // Arrange
            var mockExecutions = new List<VisitExecution>
            {
                CreateMockVisitExecution("VVE0000001", "VNF0000001", "IMO9074729", DateTime.UtcNow, "123456789"),
                CreateMockVisitExecution("VVE0000002", "VNF0000002", "IMO9319466", DateTime.UtcNow, "987654321"),
                CreateMockVisitExecution("VVE0000003", "VNF0000003", "IMO1234567", DateTime.UtcNow, "111222333")
            };

            _mockVisitExecutionRepo.Setup(repo => repo.GetAllAsync())
                .ReturnsAsync(mockExecutions);

            // Act
            var result = await _service.GetAllAsync();

            // Assert
            Assert.NotNull(result);
            var resultList = result.ToList();
            Assert.Equal(3, resultList.Count);
            _mockVisitExecutionRepo.Verify(repo => repo.GetAllAsync(), Times.Once);
        }

        /// <summary>
        /// Test: Get all VVEs - Empty list
        /// </summary>
        [Fact]
        public async Task GetAllAsync_WhenNoExecutions_ShouldReturnEmptyList()
        {
            // Arrange
            _mockVisitExecutionRepo.Setup(repo => repo.GetAllAsync())
                .ReturnsAsync(new List<VisitExecution>());

            // Act
            var result = await _service.GetAllAsync();

            // Assert
            Assert.NotNull(result);
            Assert.Empty(result);
        }

        #endregion

        #region GetByNotificationIdAsync - Integration Tests

        /// <summary>
        /// Test: Get VVEs by NotificationId - Full flow
        /// </summary>
        [Fact]
        public async Task GetByNotificationIdAsync_WithValidId_ShouldReturnExecutionsFromRepository()
        {
            // Arrange
            var notificationId = "VNF0000001";
            var mockExecutions = new List<VisitExecution>
            {
                CreateMockVisitExecution("VVE0000001", notificationId, "IMO1234567", DateTime.UtcNow, "123456789"),
                CreateMockVisitExecution("VVE0000002", notificationId, "IMO1234567", DateTime.UtcNow.AddHours(1), "123456789")
            };

            _mockVisitExecutionRepo.Setup(repo => repo.GetByNotificationIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(mockExecutions);

            // Act
            var result = await _service.GetByNotificationIdAsync(notificationId);

            // Assert
            Assert.NotNull(result);
            var resultList = result.ToList();
            Assert.Equal(2, resultList.Count);
            Assert.All(resultList, dto => Assert.Equal(notificationId, dto.NotificationId));
        }

        #endregion

        #region UnitOfWork Transaction Tests

        /// <summary>
        /// Test: Verify UnitOfWork.CompleteAsync is called to persist changes
        /// </summary>
        [Fact]
        public async Task CreateVisitExecutionAsync_ShouldCallUnitOfWorkComplete()
        {
            // Arrange
            var inputDTO = new VisitExecutionInputDTO
            {
                NotificationId = "VNF0000001",
                ActualArrivalTime = DateTime.UtcNow,
                CreatorId = "123456789"
            };

            var mockNotification = CreateMockApprovedNotification("VNF0000001", "IMO1234567");
            var mockVisitExecution = CreateMockVisitExecution("VVE0000001", "VNF0000001", "IMO1234567", DateTime.UtcNow, "123456789");

            _mockNotificationRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(mockNotification);

            _mockVisitExecutionRepo.Setup(repo => repo.GetLastVisitExecutionIdAsync())
                .ReturnsAsync((Identifier?)null);

            _mockVisitExecutionFactory.Setup(factory => factory.NewVisitExecution(
                    It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<DateTime>(), It.IsAny<string>()))
                .Returns(mockVisitExecution);

            _mockVisitExecutionRepo.Setup(repo => repo.Add(It.IsAny<VisitExecution>()))
                .ReturnsAsync(mockVisitExecution);

            _mockUnitOfWork.Setup(uow => uow.CompleteAsync())
                .ReturnsAsync(1);

            var errorMessages = new List<string>();

            // Act
            await _service.CreateVisitExecutionAsync(inputDTO, errorMessages);

            // Assert
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Once);
        }

        /// <summary>
        /// Test: Warning when no changes saved
        /// </summary>
        [Fact]
        public async Task CreateVisitExecutionAsync_WhenNoChangesSaved_ShouldAddWarning()
        {
            // Arrange
            var inputDTO = new VisitExecutionInputDTO
            {
                NotificationId = "VNF0000001",
                ActualArrivalTime = DateTime.UtcNow,
                CreatorId = "123456789"
            };

            var mockNotification = CreateMockApprovedNotification("VNF0000001", "IMO1234567");
            var mockVisitExecution = CreateMockVisitExecution("VVE0000001", "VNF0000001", "IMO1234567", DateTime.UtcNow, "123456789");

            _mockNotificationRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(mockNotification);

            _mockVisitExecutionRepo.Setup(repo => repo.GetLastVisitExecutionIdAsync())
                .ReturnsAsync((Identifier?)null);

            _mockVisitExecutionFactory.Setup(factory => factory.NewVisitExecution(
                    It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<DateTime>(), It.IsAny<string>()))
                .Returns(mockVisitExecution);

            _mockVisitExecutionRepo.Setup(repo => repo.Add(It.IsAny<VisitExecution>()))
                .ReturnsAsync(mockVisitExecution);

            _mockUnitOfWork.Setup(uow => uow.CompleteAsync())
                .ReturnsAsync(0); // No changes saved

            var errorMessages = new List<string>();

            // Act
            var result = await _service.CreateVisitExecutionAsync(inputDTO, errorMessages);

            // Assert
            Assert.NotNull(result);
            Assert.Contains(errorMessages, msg => msg.Contains("Warning"));
        }

        #endregion
    }
}
