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
using System.Threading.Tasks;
using Xunit;

namespace Application.Tests.VisitNotification
{
    public class VisitExecutionServiceTests
    {
        // Mocks
        private readonly Mock<IUnitOfWork> _mockUnitOfWork;
        private readonly Mock<IVisitExecutionRepository> _mockVisitExecutionRepo;
        private readonly Mock<INotificationRepository> _mockNotificationRepo;
        private readonly Mock<IVisitExecutionFactory> _mockVisitExecutionFactory;

        // System Under Test
        private readonly VisitExecutionService _service;

        public VisitExecutionServiceTests()
        {
            _mockUnitOfWork = new Mock<IUnitOfWork>();
            _mockVisitExecutionRepo = new Mock<IVisitExecutionRepository>();
            _mockNotificationRepo = new Mock<INotificationRepository>();
            _mockVisitExecutionFactory = new Mock<IVisitExecutionFactory>();

            // Configure UnitOfWork to return mocked repositories
            _mockUnitOfWork.Setup(uow => uow.VisitExecutionRepository).Returns(_mockVisitExecutionRepo.Object);
            _mockUnitOfWork.Setup(uow => uow.NotificationRepository).Returns(_mockNotificationRepo.Object);

            // SUT
            _service = new VisitExecutionService(
                _mockUnitOfWork.Object,
                _mockVisitExecutionFactory.Object
            );
        }

        // Test: CreateVisitExecutionAsync - Happy Path
        [Fact]
        public async Task CreateVisitExecutionAsync_WithValidApprovedNotification_ShouldReturnDTO()
        {
            // Arrange
            var notificationId = "VNF0000001";
            var actualArrivalTime = DateTime.UtcNow;
            var creatorId = "123456789";
            var vesselIMO = "IMO1234567";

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
            Assert.Equal("VVE0000001", result.Id);
            Assert.Equal(notificationId, result.NotificationId);
            Assert.Equal(vesselIMO, result.VesselIMO);
            Assert.Equal(VisitExecutionStatus.IN_PROGRESS, result.Status);
            Assert.Empty(errorMessages);
        }

        // Test: CreateVisitExecutionAsync - Notification Not Found
        [Fact]
        public async Task CreateVisitExecutionAsync_WhenNotificationNotFound_ShouldReturnNullWithError()
        {
            // Arrange
            var inputDTO = new VisitExecutionInputDTO
            {
                NotificationId = "VNF9999999",
                ActualArrivalTime = DateTime.UtcNow,
                CreatorId = "123456789"
            };

            _mockNotificationRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync((Notification?)null);

            var errorMessages = new List<string>();

            // Act
            var result = await _service.CreateVisitExecutionAsync(inputDTO, errorMessages);

            // Assert
            Assert.Null(result);
            Assert.Contains(errorMessages, msg => msg.Contains("Notification not found"));
        }

        // Test: CreateVisitExecutionAsync - Notification Not Approved
        [Fact]
        public async Task CreateVisitExecutionAsync_WhenNotificationNotApproved_ShouldReturnNullWithError()
        {
            // Arrange
            var notificationId = "VNF0000001";
            var inputDTO = new VisitExecutionInputDTO
            {
                NotificationId = notificationId,
                ActualArrivalTime = DateTime.UtcNow,
                CreatorId = "123456789"
            };

            var mockNotification = CreateMockSubmittedNotification(notificationId);

            _mockNotificationRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(mockNotification);

            var errorMessages = new List<string>();

            // Act
            var result = await _service.CreateVisitExecutionAsync(inputDTO, errorMessages);

            // Assert
            Assert.Null(result);
            Assert.Contains(errorMessages, msg => msg.Contains("must be APPROVED"));
        }

        // Test: GetByIdAsync - Happy Path
        [Fact]
        public async Task GetByIdAsync_WithValidId_ShouldReturnDTO()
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
        }

        // Test: GetAllAsync - Happy Path
        [Fact]
        public async Task GetAllAsync_ShouldReturnAllExecutions()
        {
            // Arrange
            var mockExecutions = new List<VisitExecution>
            {
                CreateMockVisitExecution("VVE0000001", "VNF0000001", "IMO1234567", DateTime.UtcNow, "123456789"),
                CreateMockVisitExecution("VVE0000002", "VNF0000002", "IMO7654321", DateTime.UtcNow, "987654321")
            };

            _mockVisitExecutionRepo.Setup(repo => repo.GetAllAsync())
                .ReturnsAsync(mockExecutions);

            // Act
            var result = await _service.GetAllAsync();

            // Assert
            Assert.NotNull(result);
            Assert.Equal(2, ((List<VisitExecutionDTO>)result).Count);
        }

        // Helper Methods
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

            // Set status to APPROVED using reflection
            typeof(Notification).GetProperty("Status")?.SetValue(notification, NotificationStatus.APPROVED);

            return notification;
        }

        private Notification CreateMockSubmittedNotification(string id)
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

            // Set status to SUBMITTED using reflection
            typeof(Notification).GetProperty("Status")?.SetValue(notification, NotificationStatus.SUBMITTED);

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
    }
}
