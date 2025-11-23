/*using Application.DTO.Resource;
using Application.Services.Resource;
using Microsoft.AspNetCore.Mvc;
using Moq;
using System.Collections.Generic;
using System.Threading.Tasks;
using WebApi.Controllers.Resource;
using Xunit;

namespace WebApi.IntegrationTests.Resource
{
    public class PhysicalResourceControllerTests
    {
        private readonly Mock<IPhysicalResourceService> _mockService;
        private readonly PhysicalResourceController _controller;

        public PhysicalResourceControllerTests()
        {
            _mockService = new Mock<IPhysicalResourceService>();
            _controller = new PhysicalResourceController(_mockService.Object);
        }

        [Fact]
        public async Task Create_WithValidDTO_ShouldReturnCreatedAtAction()
        {
            var dto = new NewPhysicalResourceDTO
            {
                Description = "Test Crane",
                Type = "CRANE",
                ContainersPerHour = 50
            };

            var resultDto = new PhysicalResourceDTO
            {
                Code = "RES0000001",
                Description = "Test Crane",
                Type = "CRANE",
                Status = "ACTIVE"
            };

            _mockService.Setup(s => s.CreateAsync(It.IsAny<NewPhysicalResourceDTO>()))
                .ReturnsAsync(resultDto);

            var actionResult = await _controller.Create(dto);

            var result = Assert.IsType<CreatedAtActionResult>(actionResult.Result);
            Assert.Equal("Search", result.ActionName);
            Assert.Equal(resultDto.Code, ((PhysicalResourceDTO)result.Value).Code);
        }

        [Fact]
        public async Task Create_WhenServiceThrowsArgumentException_ShouldReturnBadRequest()
        {
            var dto = new NewPhysicalResourceDTO
            {
                Description = "Test Crane",
                Type = "CRANE",
                ContainersPerHour = 50
            };

            _mockService.Setup(s => s.CreateAsync(It.IsAny<NewPhysicalResourceDTO>()))
                .ThrowsAsync(new ArgumentException("Invalid data"));

            var actionResult = await _controller.Create(dto);

            Assert.IsType<BadRequestObjectResult>(actionResult.Result);
        }

        [Fact]
        public async Task Search_WithFilters_ShouldReturnOk()
        {
            var dto = new PhysicalResourceDTO { Code = "RES0000001", Description = "Crane", Type = "CRANE", Status = "ACTIVE" };

            _mockService.Setup(s => s.SearchAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<string>()))
                .ReturnsAsync(new List<PhysicalResourceDTO> { dto });

            var actionResult = await _controller.Search("RES0000001", null, null, null);

            var result = Assert.IsType<OkObjectResult>(actionResult.Result);
            var list = Assert.IsAssignableFrom<IReadOnlyCollection<PhysicalResourceDTO>>(result.Value);
            Assert.Single(list);
        }

        [Fact]
        public async Task Update_WithValidDTO_ShouldReturnOk()
        {
            var code = "RES0000001";
            var updateDto = new UpdatePhysicalResourceDTO
            {
                Description = "Updated Desc",
                Status = "ACTIVE",
                SetupTimeMinutes = 10,
                ContainersPerHour = 120
            };
            var resultDto = new PhysicalResourceDTO
            {
                Code = code,
                Description = "Updated Desc",
                Status = "ACTIVE"
            };

            _mockService.Setup(s => s.UpdateAsync(code, It.IsAny<UpdatePhysicalResourceDTO>()))
                .ReturnsAsync(resultDto);

            var actionResult = await _controller.Update(code, updateDto);

            var result = Assert.IsType<OkObjectResult>(actionResult.Result);
            Assert.Equal(resultDto.Description, ((PhysicalResourceDTO)result.Value).Description);
        }

        [Fact]
        public async Task ChangeStatus_WithValidStatus_ShouldReturnNoContent()
        {
            var code = "RES0000001";

            _mockService.Setup(s => s.ChangeStatusAsync(code, "INACTIVE", "Reason"))
                .ReturnsAsync(true);

            var actionResult = await _controller.ChangeStatus(code, "INACTIVE", "Reason");

            Assert.IsType<NoContentResult>(actionResult);
        }

        [Fact]
        public async Task ChangeStatus_WhenResourceNotFound_ShouldReturnNotFound()
        {
            var code = "RES0000001";

            _mockService.Setup(s => s.ChangeStatusAsync(code, "INACTIVE", "Reason"))
                .ReturnsAsync(false);

            var actionResult = await _controller.ChangeStatus(code, "INACTIVE", "Reason");

            Assert.IsType<NotFoundObjectResult>(actionResult);
        }

        [Fact]
        public async Task GetStatusHistory_WithExistingCode_ShouldReturnOk()
        {
            var code = "RES0000001";
            var historyDto = new ResourceStatusHistoryDTO
            {
                Id = "HIS0000001",
                ResourceCode = code,
                PreviousStatus = "ACTIVE",
                NewStatus = "INACTIVE",
                Reason = "Maintenance"
            };

            _mockService.Setup(s => s.GetStatusHistoryAsync(code))
                .ReturnsAsync(new List<ResourceStatusHistoryDTO> { historyDto });

            var actionResult = await _controller.GetStatusHistory(code);

            var result = Assert.IsType<OkObjectResult>(actionResult.Result);
            var list = Assert.IsAssignableFrom<IReadOnlyCollection<ResourceStatusHistoryDTO>>(result.Value);
            Assert.Single(list);
        }
    }
}
*/