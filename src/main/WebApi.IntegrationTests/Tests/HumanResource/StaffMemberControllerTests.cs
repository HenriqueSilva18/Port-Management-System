using Application.DTO.HumanResource;
using Application.Services.HumanResource;
using Microsoft.AspNetCore.Mvc;
using WebApi.Controllers.HumanResource;


namespace WebApi.IntegrationTests.Tests.HumanResource
{
    public class StaffMemberControllerTests
    {
        // Mock for the Application Service
        private readonly Mock<IStaffMemberService> _mockService;
        // The System Under Test (SUT)
        private readonly StaffMemberController _controller;

        private const string ValidNumber = "ABC1234567";
        private readonly StaffMemberDTO _validDto = new StaffMemberDTO { MecanographicNumber = ValidNumber, Name = "Test" };
        private readonly StaffMemberDTO _updatedDto = new StaffMemberDTO { MecanographicNumber = ValidNumber, Name = "Updated" };

        public StaffMemberControllerTests()
        {
            _mockService = new Mock<IStaffMemberService>();
            _controller = new StaffMemberController(_mockService.Object);
        }

        // -----------------------------------------------------
        // C R E A T E (POST)
        // -----------------------------------------------------

        [Fact]
        public async Task CreateStaffMember_WithValidDTO_ShouldReturnCreatedAtAction()
        {
            // Setup service to return a DTO (success)
            _mockService.Setup(s => s.CreateStaffMemberAsync(It.IsAny<StaffMemberDTO>()))
                .ReturnsAsync(_validDto);

            // Act
            var actionResult = await _controller.CreateStaffMember(_validDto);

            // Assert
            var result = Assert.IsType<CreatedAtActionResult>(actionResult);
            Assert.Equal(nameof(_controller.GetStaffMemberByNumber), result.ActionName);
            Assert.Equal(ValidNumber, ((StaffMemberDTO)result.Value).MecanographicNumber);
        }

        [Fact]
        public async Task CreateStaffMember_WhenServiceThrowsArgumentException_ShouldReturnBadRequest()
        {
            // Setup service to throw an exception (e.g., duplicate ID or invalid data)
            _mockService.Setup(s => s.CreateStaffMemberAsync(It.IsAny<StaffMemberDTO>()))
                .ThrowsAsync(new ArgumentException("Staff member already exists."));

            // Act
            var actionResult = await _controller.CreateStaffMember(_validDto);

            // Assert
            var result = Assert.IsType<BadRequestObjectResult>(actionResult);
            // Verify the BadRequest contains the exception message
            Assert.Contains("Staff member already exists.", result.Value.ToString());
        }

        // -----------------------------------------------------
        // R E A D (GET)
        // -----------------------------------------------------

        [Fact]
        public async Task GetStaffMemberByNumber_WhenFound_ShouldReturnOk()
        {
            // Setup service to return a DTO (found)
            _mockService.Setup(s => s.GetByNumberAsync(ValidNumber)).ReturnsAsync(_validDto);

            // Act
            var actionResult = await _controller.GetStaffMemberByNumber(ValidNumber);

            // Assert
            var result = Assert.IsType<OkObjectResult>(actionResult);
            Assert.Equal(_validDto, result.Value);
        }

        [Fact]
        public async Task GetStaffMemberByNumber_WhenNotFound_ShouldReturnNotFound()
        {
            // Setup service to return null (not found)
            _mockService.Setup(s => s.GetByNumberAsync(ValidNumber)).ReturnsAsync((StaffMemberDTO)null);

            // Act
            var actionResult = await _controller.GetStaffMemberByNumber(ValidNumber);

            // Assert
            Assert.IsType<NotFoundObjectResult>(actionResult);
        }

        // -----------------------------------------------------
        // U P D A T E (PUT)
        // -----------------------------------------------------

        [Fact]
        public async Task UpdateStaffMember_WithValidDTO_ShouldReturnOk()
        {
            // Setup service to return the updated DTO (success)
            _mockService.Setup(s => s.UpdateStaffMemberAsync(ValidNumber, It.IsAny<StaffMemberDTO>()))
                .ReturnsAsync(_updatedDto);

            // Act
            var actionResult = await _controller.UpdateStaffMember(ValidNumber, _validDto);

            // Assert
            var result = Assert.IsType<OkObjectResult>(actionResult);
            Assert.Equal(_updatedDto, result.Value);
        }

        [Fact]
        public async Task UpdateStaffMember_WhenStaffMemberNotFound_ShouldReturnNotFound()
        {
            // Setup service to return null (not found)
            _mockService.Setup(s => s.UpdateStaffMemberAsync(ValidNumber, It.IsAny<StaffMemberDTO>()))
                .ReturnsAsync((StaffMemberDTO)null);

            // Act
            var actionResult = await _controller.UpdateStaffMember(ValidNumber, _validDto);

            // Assert
            Assert.IsType<NotFoundObjectResult>(actionResult);
        }
        
        // -----------------------------------------------------
        // R E L A T I O N S H I P S (POST/DELETE Qualification)
        // -----------------------------------------------------

        [Fact]
        public async Task AddQualification_WhenStaffMemberNotFound_ShouldReturnNotFound()
        {
            string qualCode = "QUAL1";
            // Setup service to return null (staff member not found)
            _mockService.Setup(s => s.AddQualificationToStaffMemberAsync(ValidNumber, qualCode))
                .ReturnsAsync((StaffMemberDTO)null);

            // Act
            var actionResult = await _controller.AddQualification(ValidNumber, qualCode);

            // Assert
            Assert.IsType<NotFoundObjectResult>(actionResult);
        }

        [Fact]
        public async Task AddQualification_WhenQualificationIsInvalid_ShouldReturnBadRequest()
        {
            string qualCode = "INVALID_QUAL";
            // Setup service to throw ArgumentException (e.g., qualification code invalid or already exists)
            _mockService.Setup(s => s.AddQualificationToStaffMemberAsync(ValidNumber, qualCode))
                .ThrowsAsync(new ArgumentException("Qualification not found."));

            // Act
            var actionResult = await _controller.AddQualification(ValidNumber, qualCode);

            // Assert
            var result = Assert.IsType<BadRequestObjectResult>(actionResult);
            Assert.Contains("Qualification not found.", result.Value.ToString());
        }

        [Fact]
        public async Task RemoveQualification_ShouldReturnOkOnSuccess()
        {
            string qualCode = "QUAL1";
            // Setup service to return DTO (success)
            _mockService.Setup(s => s.RemoveQualificationFromStaffMemberAsync(ValidNumber, qualCode))
                .ReturnsAsync(_updatedDto);

            // Act
            var actionResult = await _controller.RemoveQualification(ValidNumber, qualCode);

            // Assert
            Assert.IsType<OkObjectResult>(actionResult);
        }
    }
}