using Application.DTO.Dock;
using Application.Services.Dock;
using Microsoft.AspNetCore.Mvc;
using Moq;
using System.Collections.Generic;
using System.Threading.Tasks;
using WebApi.Controllers.Dock;
using Xunit;

namespace WebApi.IntegrationTests.Tests.Dock
{
    public class DockControllerTests
    {
        // Mock for the Application Service
        private readonly Mock<IDockService> _mockService;

        // System Under Test (SUT)
        private readonly DockController _controller;

        public DockControllerTests()
        {
            _mockService = new Mock<IDockService>();
            // Instantiate the controller (SUT) with the mocked service
            _controller = new DockController(_mockService.Object);
        }

        // Test for POST (Successful creation)
        [Fact]
        public async Task PostDock_WithValidDTO_ShouldReturnCreatedAtAction()
        {
            // Arrange
            var inputDto = new DockInputDTO { Name = "Test Dock" };
            var resultDto = new DockDTO { Id = "DCK0000001", Name = "Test Dock" };

            // Configure the service mock to return the DTO (simulating success)
            _mockService.Setup(s => s.CreateDockAsync(
                It.IsAny<DockInputDTO>(),
                It.IsAny<List<string>>())
            ).ReturnsAsync(resultDto);

            // Act
            var actionResult = await _controller.PostDock(inputDto);

            // Assert
            // Verify the HTTP response is 201 CreatedAtAction
            var result = Assert.IsType<CreatedAtActionResult>(actionResult.Result);
            // Verify it points to the 'GetDockById' action
            Assert.Equal(nameof(_controller.GetDockById), result.ActionName);
            // Verify the returned object is the DTO
            Assert.Equal(resultDto.Id, ((DockDTO?)result.Value)?.Id); // Added null check for safety
        }

        // Test for POST (Failed creation)
        [Fact]
        public async Task PostDock_WhenServiceFails_ShouldReturnBadRequest()
        {
            // Arrange
            var inputDto = new DockInputDTO { Name = "Bad Dock" };

            // Configure the service mock to return 'null' (simulating failure)
            _mockService.Setup(s => s.CreateDockAsync(
                It.IsAny<DockInputDTO>(),
                It.IsAny<List<string>>())
            ).ReturnsAsync((DockDTO?)null); // Use nullable DTO

            // Act
            var actionResult = await _controller.PostDock(inputDto);

            // Assert
            // Verify the HTTP response is 400 BadRequest
            Assert.IsType<BadRequestObjectResult>(actionResult.Result);
        }

        // Test for GET by ID (Not found)
        [Fact]
        public async Task GetDockById_WhenNotFound_ShouldReturnNotFound()
        {
            // Arrange
            string id = "DCK9999999";

            // Configure the service mock to return 'null' (simulating not found)
            _mockService.Setup(s => s.GetByIdAsync(id)).ReturnsAsync((DockDTO?)null); // Use nullable DTO

            // Act
            var actionResult = await _controller.GetDockById(id);

            // Assert
            // Verify the HTTP response is 404 NotFound
            var result = Assert.IsType<NotFoundObjectResult>(actionResult.Result);
            Assert.NotNull(result.Value); // Ensure Value is not null before calling ToString()
            Assert.Contains(id, result.Value.ToString());
        }

        // Test for PUT (Failed update)
        [Fact]
        public async Task PutDock_WhenServiceFails_ShouldReturnBadRequest()
        {
            // Arrange
            string id = "DCK0000001";
            var inputDto = new DockInputDTO { Name = "Updated Dock" };

            // Configure the service mock to return 'null' (simulating failure, e.g., ID doesn't exist)
            _mockService.Setup(s => s.UpdateDockAsync(
                id,
                It.IsAny<DockInputDTO>(),
                It.IsAny<List<string>>())
            ).ReturnsAsync((DockDTO?)null); // Use nullable DTO

            // Act
            var actionResult = await _controller.PutDock(id, inputDto);

            // Assert
            // Verify the HTTP response is 400 BadRequest
            Assert.IsType<BadRequestObjectResult>(actionResult);
        }
    }
}