using Application.DTO.VisitNotification;
using Application.Services.VisitNotification;
using Microsoft.AspNetCore.Mvc;
using Moq;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using WebApi.Controllers.VisitNotification;
using Xunit;

namespace WebApi.IntegrationTests.Tests.VisitNotification
{
    public class NotificationControllerTests
    {
        // Mock for the Application Service
        private readonly Mock<INotificationService> _mockService;

        // System Under Test (SUT)
        private readonly NotificationController _controller;

        public NotificationControllerTests()
        {
            _mockService = new Mock<INotificationService>();
            // Instantiate the controller (SUT) with the mocked service
            _controller = new NotificationController(_mockService.Object);
        }

        // Test for GET All
        [Fact]
        public async Task GetNotifications_ShouldReturnOk()
        {
            // Arrange
            var mockNotifications = new List<NotificationDTO>
            {
                new NotificationDTO { Id = "VNF0000001", Status = Domain.Model.VisitNotification.NotificationStatus.IN_PROGRESS },
                new NotificationDTO { Id = "VNF0000002", Status = Domain.Model.VisitNotification.NotificationStatus.SUBMITTED }
            };

            _mockService.Setup(s => s.FindNotificationsByCriteriaAsync(null, null, null, null, null, null)).ReturnsAsync(mockNotifications);

            // Act
            var actionResult = await _controller.GetNotifications(null, null, null, null, null, null);

            // Assert
            var result = Assert.IsType<OkObjectResult>(actionResult.Result);
            var notifications = Assert.IsAssignableFrom<IEnumerable<NotificationDTO>>(result.Value);
            Assert.Equal(2, notifications.Count());
        }

        // Test for GET by ID (Successful)
        [Fact]
        public async Task GetNotificationById_WithValidId_ShouldReturnOk()
        {
            // Arrange
            var notificationId = "VNF0000001";
            var mockNotification = new NotificationDTO { Id = notificationId, Status = Domain.Model.VisitNotification.NotificationStatus.SUBMITTED };

            _mockService.Setup(s => s.GetByIdAsync(notificationId)).ReturnsAsync(mockNotification);

            // Act
            var actionResult = await _controller.GetNotificationById(notificationId);

            // Assert
            var result = Assert.IsType<OkObjectResult>(actionResult.Result);
            var notification = Assert.IsType<NotificationDTO>(result.Value);
            Assert.Equal(notificationId, notification.Id);
        }

        // Test for GET by ID (Not Found)
        [Fact]
        public async Task GetNotificationById_WhenNotFound_ShouldReturnNotFound()
        {
            // Arrange
            string notificationId = "VNF9999999";

            _mockService.Setup(s => s.GetByIdAsync(notificationId)).ReturnsAsync((NotificationDTO?)null);

            // Act
            var actionResult = await _controller.GetNotificationById(notificationId);

            // Assert
            var result = Assert.IsType<NotFoundObjectResult>(actionResult.Result);
            Assert.NotNull(result.Value);
            Assert.Contains(notificationId, result.Value.ToString());
        }

        // Test for POST (Successful creation)
        [Fact]
        public async Task PostNotification_WithValidDTO_ShouldReturnCreatedAtAction()
        {
            // Arrange
            var inputDto = new NotificationInputDTO
            {
                RepresentativeCitizenId = "CIT1234567",
                VesselIMO = "IMO1234567",
                CargoVolume = 1000,
                ExpectedArrival = System.DateTime.Now.AddDays(1),
                ExpectedDeparture = System.DateTime.Now.AddDays(7),
                CargoType = Domain.Model.CargoManifest.CargoType.CONSUMER_GOODS,
                CrewInfo = new CrewInformationInputDTO
                {
                    CaptainName = "Captain Smith",
                    NumCrewMembers = 10,
                    SafetyOfficers = new List<SafetyOfficerInputDTO>()
                },
                Manifests = new List<Application.DTO.CargoManifest.ManifestWithEntriesInputDTO>()
            };

            var resultDto = new NotificationDTO { Id = "VNF0000001", Status = Domain.Model.VisitNotification.NotificationStatus.IN_PROGRESS };

            _mockService.Setup(s => s.AddNotificationAsync(It.IsAny<NotificationInputDTO>(), It.IsAny<List<string>>()))
                .ReturnsAsync(resultDto);

            // Act
            var actionResult = await _controller.PostNotification(inputDto);

            // Assert
            var result = Assert.IsType<CreatedAtActionResult>(actionResult.Result);
            Assert.Equal(nameof(_controller.GetNotificationById), result.ActionName);
            Assert.Equal("VNF0000001", ((NotificationDTO?)result.Value)?.Id);
        }

        // Test for POST (Failed creation)
        [Fact]
        public async Task PostNotification_WhenServiceFails_ShouldReturnBadRequest()
        {
            // Arrange
            var inputDto = new NotificationInputDTO
            {
                RepresentativeCitizenId = "INVALID",
                VesselIMO = "IMO1234567",
                CargoVolume = 1000,
                ExpectedArrival = System.DateTime.Now.AddDays(1),
                ExpectedDeparture = System.DateTime.Now.AddDays(7),
                CargoType = Domain.Model.CargoManifest.CargoType.CONSUMER_GOODS,
                CrewInfo = new CrewInformationInputDTO
                {
                    CaptainName = "Captain Smith",
                    NumCrewMembers = 10
                },
                Manifests = new List<Application.DTO.CargoManifest.ManifestWithEntriesInputDTO>()
            };

            _mockService.Setup(s => s.AddNotificationAsync(It.IsAny<NotificationInputDTO>(), It.IsAny<List<string>>()))
                .ReturnsAsync((NotificationDTO?)null);

            // Act
            var actionResult = await _controller.PostNotification(inputDto);

            // Assert
            Assert.IsType<BadRequestObjectResult>(actionResult.Result);
        }

        // Test for PATCH Submit (Successful)
        [Fact]
        public async Task SubmitNotification_WithValidId_ShouldReturnOk()
        {
            // Arrange
            var notificationId = "VNF0000001";
            var resultDto = new NotificationDTO { Id = notificationId, Status = Domain.Model.VisitNotification.NotificationStatus.SUBMITTED };

            _mockService.Setup(s => s.SubmitNotificationAsync(notificationId, It.IsAny<List<string>>()))
                .ReturnsAsync(resultDto);

            // Act
            var actionResult = await _controller.SubmitNotification(notificationId);

            // Assert
            var result = Assert.IsType<OkObjectResult>(actionResult.Result);
            var notification = Assert.IsType<NotificationDTO>(result.Value);
            Assert.Equal(Domain.Model.VisitNotification.NotificationStatus.SUBMITTED, notification.Status);
        }

        // Test for PATCH Submit (Failed)
        [Fact]
        public async Task SubmitNotification_WhenServiceFails_ShouldReturnBadRequest()
        {
            // Arrange
            var notificationId = "VNF9999999";

            _mockService.Setup(s => s.SubmitNotificationAsync(notificationId, It.IsAny<List<string>>()))
                .ReturnsAsync((NotificationDTO?)null);

            // Act
            var actionResult = await _controller.SubmitNotification(notificationId);

            // Assert
            Assert.IsType<BadRequestObjectResult>(actionResult.Result);
        }

        // Test for PATCH Approve (Successful)
        [Fact]
        public async Task ApproveNotification_WithValidData_ShouldReturnOk()
        {
            // Arrange
            var notificationId = "VNF0000001";
            var request = new NotificationController.ApprovalRequest
            {
                OfficerId = "CIT1234567",
                AssignedDockId = "DCK1234567"
            };

            var resultDto = new NotificationDTO
            {
                Id = notificationId,
                Status = Domain.Model.VisitNotification.NotificationStatus.APPROVED
            };

            _mockService.Setup(s => s.ApproveNotificationAsync(notificationId, request.OfficerId, request.AssignedDockId, It.IsAny<List<string>>()))
                .ReturnsAsync(resultDto);

            // Act
            var actionResult = await _controller.ApproveNotification(notificationId, request);

            // Assert
            var result = Assert.IsType<OkObjectResult>(actionResult.Result);
            var notification = Assert.IsType<NotificationDTO>(result.Value);
            Assert.Equal(Domain.Model.VisitNotification.NotificationStatus.APPROVED, notification.Status);
        }

        // Test for PATCH Approve (Failed - not found)
        [Fact]
        public async Task ApproveNotification_WhenNotFound_ShouldReturnNotFound()
        {
            // Arrange
            var notificationId = "VNF9999999";
            var request = new NotificationController.ApprovalRequest
            {
                OfficerId = "CIT1234567",
                AssignedDockId = "DCK1234567"
            };

            _mockService.Setup(s => s.ApproveNotificationAsync(notificationId, request.OfficerId, request.AssignedDockId, It.IsAny<List<string>>()))
                .Callback<string, string, string, List<string>>((id, officerId, dockId, errors) => errors.Add("Notification not found."))
                .ReturnsAsync((NotificationDTO?)null);

            // Act
            var actionResult = await _controller.ApproveNotification(notificationId, request);

            // Assert
            Assert.IsType<NotFoundObjectResult>(actionResult.Result);
        }

        // Test for PATCH Reject (Successful)
        [Fact]
        public async Task RejectNotification_WithValidData_ShouldReturnOk()
        {
            // Arrange
            var notificationId = "VNF0000001";
            var request = new NotificationController.RejectionRequest
            {
                OfficerId = "CIT1234567",
                Reason = "Insufficient documentation"
            };

            var resultDto = new NotificationDTO
            {
                Id = notificationId,
                Status = Domain.Model.VisitNotification.NotificationStatus.REJECTED,
                RejectionReason = request.Reason
            };

            _mockService.Setup(s => s.RejectNotificationAsync(notificationId, request.OfficerId, request.Reason, It.IsAny<List<string>>()))
                .ReturnsAsync(resultDto);

            // Act
            var actionResult = await _controller.RejectNotification(notificationId, request);

            // Assert
            var result = Assert.IsType<OkObjectResult>(actionResult.Result);
            var notification = Assert.IsType<NotificationDTO>(result.Value);
            Assert.Equal(Domain.Model.VisitNotification.NotificationStatus.REJECTED, notification.Status);
        }
    }
}
