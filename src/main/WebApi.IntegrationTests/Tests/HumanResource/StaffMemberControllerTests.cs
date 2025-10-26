/*using Application.DTO.HumanResource;
using Application.DTO.Qualification;
using Application.Services.HumanResource;
using Microsoft.AspNetCore.Mvc;
using Moq;
using System;
using System.Collections.Generic;
using System.Net;
using System.Threading.Tasks;
using Xunit;
using WebApi.Controllers.HumanResource; 

namespace WebApi.IntegrationTests.Tests.HumanResource
{
    public class StaffMemberControllerTests
    {
        private readonly Mock<IStaffMemberService> _mockService;
        private readonly StaffMemberController _controller;

        // Constantes para dados de teste
        private const string ValidNumber = "ABC1234567";
        private const string ValidName = "Joana Silva";
        private const string ValidEmail = "joana.silva@port.com";
        private const string ValidQualCode = "OPE1234567";
        private const string NonExistentNumber = "XYZ9999999";
        private const string ServiceExceptionMessage = "Business rule violation.";
        private const string RequiredPayloadMessage = "Staff Member payload is required.";

        // DTOs mockados
        private readonly StaffMemberDTO _validDto;
        private readonly StaffMemberDTO _updateDto;

        public StaffMemberControllerTests()
        {
            _mockService = new Mock<IStaffMemberService>();
            _controller = new StaffMemberController(_mockService.Object);

            _validDto = new StaffMemberDTO
            {
                MecanographicNumber = ValidNumber,
                Name = ValidName,
                Email = ValidEmail,
                CurrentStatus = "Available",
                Qualifications = new List<QualificationDTO>()
            };

            _updateDto = new StaffMemberDTO
            {
                Name = "Novo Nome",
                Email = "novo.email@port.com",
                CurrentStatus = "OnLeave",
                Phone = "999888777" 
            };
        }

        // ---------------------------------------------------------------------
        // 1. POST (Create) Tests
        // ---------------------------------------------------------------------

        [Fact]
        public async Task CreateStaffMember_WithValidData_ShouldReturnCreatedAtRoute()
        {
            // Arrange
            _mockService.Setup(s => s.CreateStaffMemberAsync(_validDto))
                .ReturnsAsync(_validDto);

            // Act
            var result = await _controller.CreateStaffMember(_validDto);

            // Assert
            var actionResult = Assert.IsType<CreatedAtRouteResult>(result);
            Assert.Equal((int)HttpStatusCode.Created, actionResult.StatusCode); // 201
            // CORREÇÃO: Usar o nome da rota definido no [HttpGet]
            Assert.Equal("GetStaffMemberByNumberRoute", actionResult.RouteName); 
            Assert.Equal(ValidNumber, actionResult.RouteValues["mecanographicNumber"]); 
            Assert.IsType<StaffMemberDTO>(actionResult.Value);
        }

        [Fact]
        public async Task CreateStaffMember_WhenServiceThrowsArgumentException_ShouldReturnBadRequest()
        {
            // Arrange
            _mockService.Setup(s => s.CreateStaffMemberAsync(_validDto))
                .ThrowsAsync(new ArgumentException(ServiceExceptionMessage));

            // Act
            var result = await _controller.CreateStaffMember(_validDto);

            // Assert
            var badRequest = Assert.IsType<BadRequestObjectResult>(result);
            Assert.Equal((int)HttpStatusCode.BadRequest, badRequest.StatusCode); // 400
            // CORREÇÃO: O Controller agora devolve a string pura.
            Assert.Equal(ServiceExceptionMessage, badRequest.Value);
        }
        
        [Fact]
        public async Task CreateStaffMember_WithNullPayload_ShouldReturnBadRequest()
        {
            // Act
            var result = await _controller.CreateStaffMember(null);

            // Assert
            var badRequest = Assert.IsType<BadRequestObjectResult>(result);
            // CORREÇÃO: O Controller devolve a string pura.
            Assert.Equal(RequiredPayloadMessage, badRequest.Value);
        }


        // ---------------------------------------------------------------------
        // 2. GET (Read) Tests
        // ---------------------------------------------------------------------

        [Fact]
        public async Task GetStaffMemberByNumber_WhenFound_ShouldReturnOk()
        {
            // Arrange
            _mockService.Setup(s => s.GetByNumberAsync(ValidNumber))
                .ReturnsAsync(_validDto);

            // Act
            var result = await _controller.GetStaffMemberByNumber(ValidNumber);

            // Assert
            var okResult = Assert.IsType<OkObjectResult>(result);
            Assert.Equal((int)HttpStatusCode.OK, okResult.StatusCode); // 200
            Assert.Equal(ValidNumber, ((StaffMemberDTO)okResult.Value).MecanographicNumber);
        }

        [Fact]
        public async Task GetStaffMemberByNumber_WhenNotFound_ShouldReturnNotFound()
        {
            // Arrange
            // CORREÇÃO DE NULLABILITY (Se o NRT estiver ativo)
            _mockService.Setup(s => s.GetByNumberAsync(NonExistentNumber))
                .ReturnsAsync((StaffMemberDTO?)null); 

            // Act
            var result = await _controller.GetStaffMemberByNumber(NonExistentNumber);

            // Assert
            var notFoundResult = Assert.IsType<NotFoundObjectResult>(result);
            Assert.Equal((int)HttpStatusCode.NotFound, notFoundResult.StatusCode); // 404
            Assert.Contains($"Staff Member with number '{NonExistentNumber}' not found.", notFoundResult.Value.ToString());
        }

        // ---------------------------------------------------------------------
        // 3. PUT (Update) Tests
        // ---------------------------------------------------------------------

        [Fact]
        public async Task UpdateStaffMember_WhenFoundAndValid_ShouldReturnOk()
        {
            // Arrange
            _mockService.Setup(s => s.UpdateStaffMemberAsync(ValidNumber, _updateDto))
                .ReturnsAsync(_updateDto);

            // Act
            var result = await _controller.UpdateStaffMember(ValidNumber, _updateDto);

            // Assert
            var okResult = Assert.IsType<OkObjectResult>(result);
            Assert.Equal((int)HttpStatusCode.OK, okResult.StatusCode); // 200
            Assert.Equal("Novo Nome", ((StaffMemberDTO)okResult.Value).Name);
        }

        [Fact]
        public async Task UpdateStaffMember_WhenNotFound_ShouldReturnNotFound()
        {
            // Arrange
            // CORREÇÃO DE NULLABILITY (Se o NRT estiver ativo)
            _mockService.Setup(s => s.UpdateStaffMemberAsync(NonExistentNumber, _updateDto))
                .ReturnsAsync((StaffMemberDTO?)null);

            // Act
            var result = await _controller.UpdateStaffMember(NonExistentNumber, _updateDto);

            // Assert
            var notFoundResult = Assert.IsType<NotFoundObjectResult>(result);
            Assert.Equal((int)HttpStatusCode.NotFound, notFoundResult.StatusCode); // 404
            Assert.Contains($"Staff Member with number '{NonExistentNumber}' not found.", notFoundResult.Value.ToString());
        }

        [Fact]
        public async Task UpdateStaffMember_WhenServiceThrowsArgumentException_ShouldReturnBadRequest()
        {
            // Arrange
            _mockService.Setup(s => s.UpdateStaffMemberAsync(ValidNumber, _updateDto))
                .ThrowsAsync(new ArgumentException(ServiceExceptionMessage));

            // Act
            var result = await _controller.UpdateStaffMember(ValidNumber, _updateDto);

            // Assert
            var badRequest = Assert.IsType<BadRequestObjectResult>(result);
            Assert.Equal((int)HttpStatusCode.BadRequest, badRequest.StatusCode); // 400
            // CORREÇÃO: O Controller agora devolve a string pura.
            Assert.Equal(ServiceExceptionMessage, badRequest.Value);
        }

        // ---------------------------------------------------------------------
        // 4. DELETE Tests
        // ---------------------------------------------------------------------

        [Fact]
        public async Task DeleteStaffMember_WhenFound_ShouldReturnNoContent()
        {
            // Arrange
            _mockService.Setup(s => s.DeleteStaffMemberAsync(ValidNumber))
                .ReturnsAsync(true);

            // Act
            var result = await _controller.DeleteStaffMember(ValidNumber);

            // Assert
            Assert.IsType<NoContentResult>(result);
            Assert.Equal((int)HttpStatusCode.NoContent, ((NoContentResult)result).StatusCode); // 204
        }

        [Fact]
        public async Task DeleteStaffMember_WhenNotFound_ShouldReturnNotFound()
        {
            // Arrange
            _mockService.Setup(s => s.DeleteStaffMemberAsync(NonExistentNumber))
                .ReturnsAsync(false);

            // Act
            var result = await _controller.DeleteStaffMember(NonExistentNumber);

            // Assert
            var notFoundResult = Assert.IsType<NotFoundObjectResult>(result);
            Assert.Equal((int)HttpStatusCode.NotFound, notFoundResult.StatusCode); // 404
            Assert.Contains($"Staff Member with number '{NonExistentNumber}' not found.", notFoundResult.Value.ToString());
        }

        // ---------------------------------------------------------------------
        // 5. QUALIFICATION Management Tests (PUT / DELETE)
        // ---------------------------------------------------------------------

        [Fact]
        public async Task AddQualification_WhenSuccessful_ShouldReturnOk()
        {
            // Arrange
            _mockService.Setup(s => s.AddQualificationToStaffMemberAsync(ValidNumber, ValidQualCode))
                .ReturnsAsync(_validDto); 

            // Act
            var result = await _controller.AddQualification(ValidNumber, ValidQualCode);

            // Assert
            var okResult = Assert.IsType<OkObjectResult>(result);
            Assert.Equal((int)HttpStatusCode.OK, okResult.StatusCode); // 200
            Assert.IsType<StaffMemberDTO>(okResult.Value);
        }

        [Fact]
        public async Task AddQualification_WhenStaffMemberNotFound_ShouldReturnNotFound()
        {
            // Arrange
            // CORREÇÃO DE NULLABILITY (Se o NRT estiver ativo)
            _mockService.Setup(s => s.AddQualificationToStaffMemberAsync(NonExistentNumber, ValidQualCode))
                .ReturnsAsync((StaffMemberDTO?)null);

            // Act
            var result = await _controller.AddQualification(NonExistentNumber, ValidQualCode);

            // Assert
            var notFoundResult = Assert.IsType<NotFoundObjectResult>(result);
            Assert.Equal((int)HttpStatusCode.NotFound, notFoundResult.StatusCode); // 404
            Assert.Contains($"Staff Member with number '{NonExistentNumber}' not found.", notFoundResult.Value.ToString());
        }
        
        [Fact]
        public async Task AddQualification_WhenServiceThrowsArgumentException_ShouldReturnBadRequest()
        {
            // Arrange
            _mockService.Setup(s => s.AddQualificationToStaffMemberAsync(ValidNumber, ValidQualCode))
                .ThrowsAsync(new ArgumentException(ServiceExceptionMessage));

            // Act
            var result = await _controller.AddQualification(ValidNumber, ValidQualCode);

            // Assert
            var badRequest = Assert.IsType<BadRequestObjectResult>(result);
            Assert.Equal((int)HttpStatusCode.BadRequest, badRequest.StatusCode); // 400
            // CORREÇÃO: O Controller agora devolve a string pura.
            Assert.Equal(ServiceExceptionMessage, badRequest.Value);
        }

        [Fact]
        public async Task RemoveQualification_WhenSuccessful_ShouldReturnOk()
        {
            // Arrange
            _mockService.Setup(s => s.RemoveQualificationFromStaffMemberAsync(ValidNumber, ValidQualCode))
                .ReturnsAsync(_validDto); 

            // Act
            var result = await _controller.RemoveQualification(ValidNumber, ValidQualCode);

            // Assert
            var okResult = Assert.IsType<OkObjectResult>(result);
            Assert.Equal((int)HttpStatusCode.OK, okResult.StatusCode); // 200
            Assert.IsType<StaffMemberDTO>(okResult.Value);
        }

        [Fact]
        public async Task RemoveQualification_WhenStaffMemberNotFound_ShouldReturnNotFound()
        {
            // Arrange
            // CORREÇÃO DE NULLABILITY (Se o NRT estiver ativo)
            _mockService.Setup(s => s.RemoveQualificationFromStaffMemberAsync(NonExistentNumber, ValidQualCode))
                .ReturnsAsync((StaffMemberDTO?)null);

            // Act
            var result = await _controller.RemoveQualification(NonExistentNumber, ValidQualCode);

            // Assert
            var notFoundResult = Assert.IsType<NotFoundObjectResult>(result);
            Assert.Equal((int)HttpStatusCode.NotFound, notFoundResult.StatusCode); // 404
            Assert.Contains($"Staff Member with number '{NonExistentNumber}' not found.", notFoundResult.Value.ToString());
        }
    }
}*/