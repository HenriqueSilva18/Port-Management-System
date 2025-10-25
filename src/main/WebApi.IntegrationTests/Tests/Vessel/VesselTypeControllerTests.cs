using Application.DTO.Vessel;
using Application.Services.Vessel;
using Microsoft.AspNetCore.Mvc;
using Moq;
using System.Collections.Generic;
using System.Threading.Tasks;
using WebApi.Controllers.Vessel;
using Xunit;

namespace Application.Tests.Vessel
{
    public class VesselTypeControllerTests
    {
        // Mock for the Application Service
        private readonly Mock<IVesselTypeService> _mockService;
        // The System Under Test (SUT)
        private readonly VesselTypeController _controller;

        // Constructor runs before each test to set up mocks
        public VesselTypeControllerTests()
        {
            _mockService = new Mock<IVesselTypeService>();
            // Instantiate the controller (SUT) with the mocked service
            _controller = new VesselTypeController(_mockService.Object);
        }

        // Test case for successful creation (POST)
        [Fact]
        public async Task CreateVesselType_WithValidDTO_ShouldReturnCreatedAtAction()
        {
            var dto = new VesselTypeDTO { Name = "Tanker" };
            
            // Setup the mock service to return the DTO (simulating success)
            _mockService.Setup(s => s.CreateVesselTypeAsync(It.IsAny<VesselTypeDTO>(), It.IsAny<List<string>>()))
                .ReturnsAsync(dto);

            // Act
            var actionResult = await _controller.CreateVesselType(dto);

            // Assert
            // Verify the HTTP response is 201 CreatedAtAction
            var result = Assert.IsType<CreatedAtActionResult>(actionResult.Result);
            // Verify it points to the 'GetVesselTypeByName' action
            Assert.Equal(nameof(_controller.GetVesselTypeByName), result.ActionName);
            // Verify the returned object is the DTO
            Assert.Equal(dto.Name, ((VesselTypeDTO)result.Value).Name);
        }

        // Test case for failed creation (POST)
        [Fact]
        public async Task CreateVesselType_WhenServiceFails_ShouldReturnBadRequest()
        {
            // Arrange
            var dto = new VesselTypeDTO { Name = "Duplicate" };
            
            // Setup the mock service to return 'null' (simulating a failure, e.g., duplicate name)
            _mockService.Setup(s => s.CreateVesselTypeAsync(It.IsAny<VesselTypeDTO>(), It.IsAny<List<string>>()))
                .ReturnsAsync((VesselTypeDTO)null);

            // Act
            var actionResult = await _controller.CreateVesselType(dto);

            // Assert
            // Verify the HTTP response is 400 BadRequest
            Assert.IsType<BadRequestObjectResult>(actionResult.Result);
        }

        // Test case for getting a non-existent resource (GET)
        [Fact]
        public async Task GetVesselTypeByName_WhenNotFound_ShouldReturnNotFound()
        {
            string name = "NonExistent";
            
            // Setup the mock service to return 'null' (simulating not found)
            _mockService.Setup(s => s.GetByNameAsync(name)).ReturnsAsync((VesselTypeDTO)null);

            // Act
            var actionResult = await _controller.GetVesselTypeByName(name);

            // Assert
            // Verify the HTTP response is 404 NotFound
            Assert.IsType<NotFoundResult>(actionResult.Result);
        }
    }
}