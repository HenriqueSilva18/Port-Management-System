using Application.DTO.VisitNotification;
using Application.Services.VisitNotification;
using DataModel.UnitOfWork;
using Domain.Factory.VisitNotification;
using Domain.IRepository.VisitNotification;
using Domain.IRepository.ShippingAgent;
using Domain.IRepository.Vessel;
using Domain.IRepository.Dock;
using Domain.Model.VisitNotification;
using Domain.Model.CargoManifest;
using Domain.Model.Shared;
using Domain.Model.Vessel;
using Moq;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Xunit;
using System.Reflection;

namespace Application.Tests.VisitNotification
{
    public class NotificationServiceTests
    {
        // Mocks
        private readonly Mock<IUnitOfWork> _mockUnitOfWork;
        private readonly Mock<INotificationRepository> _mockNotificationRepo;
        private readonly Mock<INotificationFactory> _mockNotificationFactory;
        private readonly Mock<IRepresentativeRepository> _mockRepresentativeRepo;
        private readonly Mock<IOrganizationRepository> _mockOrganizationRepo;
        private readonly Mock<IVesselRecordRepository> _mockVesselRecordRepo;
        private readonly Mock<IDockRepository> _mockDockRepo;

        // System Under Test
        private readonly NotificationService _service;

        public NotificationServiceTests()
        {
            _mockUnitOfWork = new Mock<IUnitOfWork>();
            _mockNotificationRepo = new Mock<INotificationRepository>();
            _mockNotificationFactory = new Mock<INotificationFactory>();
            _mockRepresentativeRepo = new Mock<IRepresentativeRepository>();
            _mockOrganizationRepo = new Mock<IOrganizationRepository>();
            _mockVesselRecordRepo = new Mock<IVesselRecordRepository>();
            _mockDockRepo = new Mock<IDockRepository>();

            // Configure UnitOfWork to return mocked repositories
            _mockUnitOfWork.Setup(uow => uow.NotificationRepository).Returns(_mockNotificationRepo.Object);
            _mockUnitOfWork.Setup(uow => uow.RepresentativeRepository).Returns(_mockRepresentativeRepo.Object);
            _mockUnitOfWork.Setup(uow => uow.OrganizationRepository).Returns(_mockOrganizationRepo.Object);
            _mockUnitOfWork.Setup(uow => uow.VesselRecordRepository).Returns(_mockVesselRecordRepo.Object);
            _mockUnitOfWork.Setup(uow => uow.DockRepository).Returns(_mockDockRepo.Object);
            _mockUnitOfWork.Setup(uow => uow.ManifestRepository).Returns(new Mock<Domain.IRepository.CargoManifest.IManifestRepository>().Object);
            _mockUnitOfWork.Setup(uow => uow.ManifestEntryRepository).Returns(new Mock<Domain.IRepository.CargoManifest.IManifestEntryRepository>().Object);

            // SUT
            _service = new NotificationService(
                _mockUnitOfWork.Object,
                _mockNotificationFactory.Object,
                new Mock<Domain.Factory.CargoManifest.IManifestFactory>().Object,
                new Mock<Domain.Factory.CargoManifest.IManifestEntryFactory>().Object,
                new Mock<ISafetyOfficerRepository>().Object
            );
        }

        // Test: GetByIdAsync - Happy Path
        [Fact]
        public async Task GetByIdAsync_WithValidId_ShouldReturnDTO()
        {
            // Arrange
            var notificationId = "VNF1234567";
            var mockNotification = CreateMockNotification();

            _mockNotificationRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(mockNotification);

            // Act
            var result = await _service.GetByIdAsync(notificationId);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(notificationId, result.Id);
        }

        // Test: GetByIdAsync - Not Found
        [Fact]
        public async Task GetByIdAsync_WhenNotFound_ShouldReturnNull()
        {
            // Arrange
            var invalidId = "VNF9999999";

            _mockNotificationRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync((Notification?)null);

            // Act
            var result = await _service.GetByIdAsync(invalidId);

            // Assert
            Assert.Null(result);
        }

        // Test: GetByIdAsync - Invalid ID format
        [Fact]
        public async Task GetByIdAsync_WithInvalidIdFormat_ShouldReturnNull()
        {
            // Arrange
            var invalidFormat = "NOT_VNF_FORMAT";

            // Act
            var result = await _service.GetByIdAsync(invalidFormat);

            // Assert
            Assert.Null(result);
        }

        // Test: SubmitNotificationAsync - Happy Path
        [Fact]
        public async Task SubmitNotificationAsync_WithValidInProgressStatus_ShouldReturnDTO()
        {
            // Arrange
            var notificationId = "VNF1234567";
            var errorMessages = new List<string>();
            var mockNotification = CreateMockNotification();
            SetNotificationStatus(mockNotification, NotificationStatus.IN_PROGRESS);

            _mockNotificationRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(mockNotification);
            _mockNotificationRepo.Setup(repo => repo.Update(It.IsAny<Notification>(), It.IsAny<List<string>>()))
                .ReturnsAsync(mockNotification);
            _mockUnitOfWork.Setup(uow => uow.CompleteAsync()).ReturnsAsync(1);

            // Act
            var result = await _service.SubmitNotificationAsync(notificationId, errorMessages);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(NotificationStatus.SUBMITTED, mockNotification.Status);

            // Verify repository was called
            _mockNotificationRepo.Verify(repo => repo.Update(It.IsAny<Notification>(), It.IsAny<List<string>>()), Times.Once);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Once);
        }

        // Test: SubmitNotificationAsync - Invalid status
        [Fact]
        public async Task SubmitNotificationAsync_WithApprovedStatus_ShouldReturnNull()
        {
            // Arrange
            var notificationId = "VNF1234567";
            var errorMessages = new List<string>();
            var mockNotification = CreateMockNotification();
            SetNotificationStatus(mockNotification, NotificationStatus.APPROVED); // Invalid status

            _mockNotificationRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(mockNotification);

            // Act
            var result = await _service.SubmitNotificationAsync(notificationId, errorMessages);

            // Assert
            Assert.Null(result);
            Assert.NotEmpty(errorMessages);
            Assert.Contains("cannot be submitted", errorMessages.First());
        }

        // Test: ApproveNotificationAsync - Happy Path
        [Fact]
        public async Task ApproveNotificationAsync_WithValidSubmittedNotification_ShouldReturnDTO()
        {
            // Arrange
            var notificationId = "VNF1234567";
            var officerId = "CIT1234567";
            var dockId = "DCK1234567";
            var errorMessages = new List<string>();
            var mockNotification = CreateMockNotification();
            SetNotificationStatus(mockNotification, NotificationStatus.SUBMITTED);

            // Mock repositories
            _mockNotificationRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(mockNotification);
            var mockDock = CreateMockDock();
            _mockDockRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(mockDock);
            var mockVesselRecord = CreateMockVesselRecord();
            _mockVesselRecordRepo.Setup(repo => repo.GetVesselRecordByImoAsync(It.IsAny<IMO>()))
                .ReturnsAsync(mockVesselRecord);
            _mockNotificationRepo.Setup(repo => repo.Update(It.IsAny<Notification>(), It.IsAny<List<string>>()))
                .ReturnsAsync(mockNotification);
            _mockUnitOfWork.Setup(uow => uow.CompleteAsync()).ReturnsAsync(1);

            // Act
            var result = await _service.ApproveNotificationAsync(notificationId, officerId, dockId, errorMessages);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(NotificationStatus.APPROVED, mockNotification.Status);
            Assert.NotNull(mockNotification.AssignedDock);

            // Verify interactions
            _mockNotificationRepo.Verify(repo => repo.Update(It.IsAny<Notification>(), It.IsAny<List<string>>()), Times.Once);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Once);
        }

        // Test: ApproveNotificationAsync - Notification not found
        [Fact]
        public async Task ApproveNotificationAsync_WhenNotificationNotFound_ShouldReturnNull()
        {
            // Arrange
            var notificationId = "VNF1234567";
            var officerId = "CIT1234567";
            var dockId = "DCK1234567";
            var errorMessages = new List<string>();

            _mockNotificationRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync((Notification?)null);

            // Act
            var result = await _service.ApproveNotificationAsync(notificationId, officerId, dockId, errorMessages);

            // Assert
            Assert.Null(result);
            Assert.NotEmpty(errorMessages);
            Assert.Contains("not found", errorMessages.First());
        }

        // Test: RejectNotificationAsync - Happy Path
        [Fact]
        public async Task RejectNotificationAsync_WithValidSubmittedNotification_ShouldReturnDTO()
        {
            // Arrange
            var notificationId = "VNF1234567";
            var officerId = "CIT1234567";
            var reason = "Insufficient documentation";
            var errorMessages = new List<string>();
            var mockNotification = CreateMockNotification();
            SetNotificationStatus(mockNotification, NotificationStatus.SUBMITTED);

            _mockNotificationRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(mockNotification);
            _mockNotificationRepo.Setup(repo => repo.Update(It.IsAny<Notification>(), It.IsAny<List<string>>()))
                .ReturnsAsync(mockNotification);
            _mockUnitOfWork.Setup(uow => uow.CompleteAsync()).ReturnsAsync(1);

            // Act
            var result = await _service.RejectNotificationAsync(notificationId, officerId, reason, errorMessages);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(NotificationStatus.REJECTED, mockNotification.Status);
            Assert.Equal(reason, mockNotification.RejectionReason);

            // Verify interactions
            _mockNotificationRepo.Verify(repo => repo.Update(It.IsAny<Notification>(), It.IsAny<List<string>>()), Times.Once);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Once);
        }

        // Test: RejectNotificationAsync - Empty reason
        [Fact]
        public async Task RejectNotificationAsync_WithEmptyReason_ShouldReturnNull()
        {
            // Arrange
            var notificationId = "VNF1234567";
            var officerId = "CIT1234567";
            var reason = "";
            var errorMessages = new List<string>();
            var mockNotification = CreateMockNotification();
            SetNotificationStatus(mockNotification, NotificationStatus.SUBMITTED);

            _mockNotificationRepo.Setup(repo => repo.GetByIdAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(mockNotification);

            // Act
            var result = await _service.RejectNotificationAsync(notificationId, officerId, reason, errorMessages);

            // Assert
            Assert.Null(result);
            Assert.NotEmpty(errorMessages);
            Assert.Contains("must be provided", errorMessages.First());
        }

        // --- Helper Methods ---

        private Notification CreateMockNotification()
        {
            var id = new Identifier("VNF1234567");
            var repId = new CitizenId("REP1234567");
            var orgId = new Identifier("ORG1234567");
            var vesselIMO = new IMO("IMO1234567");
            var crewInfo = new CrewInformation("Captain Smith", 10);

            return new Notification(
                id,
                repId,
                orgId,
                vesselIMO,
                cargoVolume: 1000,
                specialRequirements: "Handle with care",
                expectedArrival: DateTime.Now.AddDays(1),
                expectedDeparture: DateTime.Now.AddDays(7),
                CargoType.CONSUMER_GOODS,
                crewInfo
            );
        }

        private Domain.Model.Dock.Dock CreateMockDock()
        {
            var id = new Identifier("DCK1234567");
            var location = new Location("Porto");
            var vesselType = new VesselType("ContainerShip", "Description", 100, 10, 10, 10);
            var types = new List<Domain.Model.Vessel.IVesselType> { vesselType };

            return new Domain.Model.Dock.Dock(id, location, "Test Dock", 100, 10, 10, types);
        }

        private VesselRecord CreateMockVesselRecord()
        {
            var imoValue = "IMO1234567";
            var vesselType = new VesselType("ContainerShip", "Description", 100, 10, 10, 10);

            return new VesselRecord(imoValue, "Test Vessel", "Test Owner", vesselType);
        }

        // Helper method to set the Status property using reflection
        private void SetNotificationStatus(Notification notification, NotificationStatus status)
        {
            var statusProperty = typeof(Notification).GetProperty("Status");
            if (statusProperty != null && statusProperty.CanWrite)
            {
                statusProperty.SetValue(notification, status);
            }
            else
            {
                // Try using reflection to set the private property
                var field = typeof(Notification).GetField("Status", BindingFlags.Instance | BindingFlags.NonPublic | BindingFlags.Public);
                field?.SetValue(notification, status);
            }
        }
    }
}

