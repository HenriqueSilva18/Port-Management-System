using Application.DTO.Qualification;
using Application.Services.Qualification;
using Microsoft.AspNetCore.Mvc;
using Moq;
using System.Collections.Generic;
using System.Threading.Tasks;
using WebApi.Controllers.Qualification;
using Xunit;

namespace WebApi.Tests.Controllers.Qualification
{
    public class QualificationControllerTests
    {
        // Mock do Application Service
        private readonly Mock<IQualificationService> _mockService;

        // System Under Test (SUT)
        private readonly QualificationController _controller;

        public QualificationControllerTests()
        {
            _mockService = new Mock<IQualificationService>();
            _controller = new QualificationController(_mockService.Object);
        }

        // ===== TEST 1: POST (sucesso) =====
        [Fact]
        public async Task PostQualification_WithValidDTO_ShouldReturnCreatedAtAction()
        {
            // Arrange
            var inputDto = new NameQualificationDTO { Name = "Marine Engineering" };
            var resultDto = new QualificationDTO { Code = "QUA0000001", Name = "Marine Engineering" };

            _mockService.Setup(s => s.CreateQualificationAsync(
                It.IsAny<NameQualificationDTO>())
            ).ReturnsAsync(resultDto);

            // Act
            var actionResult = await _controller.CreateQualification(inputDto);

            // Assert
            var result = Assert.IsType<CreatedResult>(actionResult);
            var dto = Assert.IsType<QualificationDTO>(result.Value);
            Assert.Equal("QUA0000001", dto.Code);
            Assert.Equal("Marine Engineering", dto.Name);
        }

        // ===== TEST 2: POST (falha - null DTO) =====
        [Fact]
        public async Task PostQualification_WithNullDTO_ShouldReturnBadRequest()
        {
            // Act
            var actionResult = await _controller.CreateQualification(null!);

            // Assert
            var result = Assert.IsType<BadRequestObjectResult>(actionResult);
            Assert.Equal("The Qualification payload is required.", result.Value);
        }

        // ===== TEST 3: POST (falha - service lança exceção) =====
        [Fact]
        public async Task PostQualification_WhenServiceThrowsException_ShouldReturnBadRequest()
        {
            // Arrange
            var inputDto = new NameQualificationDTO { Name = "Duplicate Name" };
            _mockService.Setup(s => s.CreateQualificationAsync(It.IsAny<NameQualificationDTO>()))
                .ThrowsAsync(new ArgumentException("A qualification with name 'Duplicate Name' already exists."));

            // Act
            var actionResult = await _controller.CreateQualification(inputDto);

            // Assert
            var result = Assert.IsType<BadRequestObjectResult>(actionResult);
            Assert.Contains("already exists", result.Value?.ToString());
        }

        // ===== TEST 4: PUT (sucesso) =====
        [Fact]
        public async Task PutQualification_WithValidDTO_ShouldReturnOk()
        {
            // Arrange
            string code = "QUA0000001";
            var inputDto = new NameQualificationDTO { Name = "Updated Qualification" };
            var resultDto = new QualificationDTO { Code = code, Name = "Updated Qualification" };

            _mockService.Setup(s => s.UpdateQualificationAsync(code, It.IsAny<NameQualificationDTO>()))
                .ReturnsAsync(resultDto);

            // Act
            var actionResult = await _controller.UpdateQualification(code, inputDto);

            // Assert
            var result = Assert.IsType<OkObjectResult>(actionResult);
            var dto = Assert.IsType<QualificationDTO>(result.Value);
            Assert.Equal(code, dto.Code);
            Assert.Equal("Updated Qualification", dto.Name);
        }

        // ===== TEST 5: PUT (falha - não encontrado) =====
        [Fact]
        public async Task PutQualification_WhenNotFound_ShouldReturnNotFound()
        {
            // Arrange
            string code = "QUA9999999";
            var inputDto = new NameQualificationDTO { Name = "Updated Name" };

            _mockService.Setup(s => s.UpdateQualificationAsync(code, It.IsAny<NameQualificationDTO>()))
                .ReturnsAsync((QualificationDTO?)null);

            // Act
            var actionResult = await _controller.UpdateQualification(code, inputDto);

            // Assert
            var result = Assert.IsType<NotFoundObjectResult>(actionResult);
            Assert.Contains(code, result.Value.ToString());
        }

        // ===== TEST 6: GET (listar todos) =====
        [Fact]
        public async Task GetQualifications_ShouldReturnOkWithList()
        {
            // Arrange
            var qualifications = new List<QualificationDTO>
            {
                new QualificationDTO { Code = "QUA0000001", Name = "Marine Engineering" },
                new QualificationDTO { Code = "QUA0000002", Name = "Port Operations" }
            };

            _mockService.Setup(s => s.GetQualificationsAsync(null, null))
                .ReturnsAsync(qualifications);

            // Act
            var actionResult = await _controller.GetQualifications();

            // Assert
            var result = Assert.IsType<OkObjectResult>(actionResult);
            var list = Assert.IsAssignableFrom<IEnumerable<QualificationDTO>>(result.Value);
            Assert.Equal(2, ((List<QualificationDTO>)list).Count);
        }

        // ===== TEST 7: GET (com filtros) =====
        [Fact]
        public async Task GetQualifications_WithFilters_ShouldReturnFilteredList()
        {
            // Arrange
            var qualifications = new List<QualificationDTO>
            {
                new QualificationDTO { Code = "QUA0000001", Name = "Marine Engineering" }
            };

            _mockService.Setup(s => s.GetQualificationsAsync("QUA0000001", null))
                .ReturnsAsync(qualifications);

            // Act
            var actionResult = await _controller.GetQualifications("QUA0000001", null);

            // Assert
            var result = Assert.IsType<OkObjectResult>(actionResult);
            var list = Assert.IsAssignableFrom<IEnumerable<QualificationDTO>>(result.Value);
            Assert.Single(list);
        }

        // ===== TEST 8: DELETE (sucesso) =====
        [Fact]
        public async Task DeleteQualification_WithValidCode_ShouldReturnNoContent()
        {
            // Arrange
            string code = "QUA0000001";
            _mockService.Setup(s => s.DeleteQualificationAsync(code)).ReturnsAsync(true);

            // Act
            var result = await _controller.DeleteQualification(code);

            // Assert
            Assert.IsType<NoContentResult>(result);
        }

        // ===== TEST 9: DELETE (falha - não encontrado) =====
        [Fact]
        public async Task DeleteQualification_WhenNotFound_ShouldReturnNotFound()
        {
            // Arrange
            string code = "QUA9999999";
            _mockService.Setup(s => s.DeleteQualificationAsync(code)).ReturnsAsync(false);

            // Act
            var result = await _controller.DeleteQualification(code);

            // Assert
            var notFound = Assert.IsType<NotFoundObjectResult>(result);
            Assert.Contains(code, notFound.Value.ToString());
        }
    }
}
