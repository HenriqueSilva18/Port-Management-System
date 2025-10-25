using Application.DTO.HumanResource;
using Application.DTO.Qualification;
using Application.Services.HumanResource;
using DataModel.UnitOfWork;
using Domain.Factory.HumanResource;
using Domain.IRepository.HumanResource;
using Domain.IRepository.Qualification;
using Domain.Model.HumanResource;
using Domain.Model.Qualification;
using Domain.Model.Shared;

namespace Application.Tests.HumanResource
{
    // The test class for the application service, ensuring business logic flow and dependency orchestration.
    public class StaffMemberServiceTests
    {
        // Mocks for dependencies, allowing isolation of the service logic.
        private readonly Mock<IUnitOfWork> _mockUnitOfWork;
        private readonly Mock<IStaffMemberRepository> _mockStaffMemberRepo;
        private readonly Mock<IQualificationRepository> _mockQualificationRepo;
        private readonly Mock<IStaffMemberFactory> _mockStaffMemberFactory;
        
        // The System Under Test (SUT) - the service implementation.
        private readonly StaffMemberService _service;

        // Constants for robust and reusable test data.
        private const string ValidNumber = "ABC1234567";
        private const string ValidName = "Joana Silva";
        private const string ValidEmail = "joana.silva@port.com";
        private const string ValidStatusString = "Available";
        private const string ValidQualCode = "OPE1234567";

        // Domain Model entities used for setting up mock return values.
        private readonly Qualification _mockQualification;
        private readonly StaffMember _mockStaffMember;
        
        /// <summary>
        /// Initializes mock dependencies and the service instance before each test.
        /// </summary>
        public StaffMemberServiceTests()
        {
            _mockUnitOfWork = new Mock<IUnitOfWork>();
            _mockStaffMemberRepo = new Mock<IStaffMemberRepository>();
            _mockQualificationRepo = new Mock<IQualificationRepository>();
            _mockStaffMemberFactory = new Mock<IStaffMemberFactory>();

            // Setup common entities used as mock return values.
            // Note: Qualification constructor uses a Value Object (Identifier).
            _mockQualification = new Qualification(new Identifier(ValidQualCode), "Senior Operator");
            _mockStaffMember = new StaffMember(
                ValidNumber, ValidName, ValidEmail, "912345678", CurrentStatus.Available, new List<Qualification>()
            );

            // Instantiate the service (SUT) by injecting all mocked dependencies.
            _service = new StaffMemberService(
                _mockUnitOfWork.Object, 
                _mockStaffMemberRepo.Object, 
                _mockQualificationRepo.Object,
                _mockStaffMemberFactory.Object
            );
        }

        // ---------------------------------------------------------------------
        // 1. CREATE TESTS
        // ---------------------------------------------------------------------

        [Fact]
        public async Task CreateStaffMemberAsync_WithValidDTO_ShouldReturnDTO()
        {
            // Arrange
            var createDto = new StaffMemberDTO 
            { 
                MecanographicNumber = ValidNumber, 
                Name = ValidName, 
                Email = ValidEmail,
                CurrentStatus = ValidStatusString,
                Qualifications = new List<QualificationDTO>()
            };
            
            // Setup 1: Repository confirms the Staff Member does NOT exist (pre-condition for creation).
            _mockStaffMemberRepo.Setup(repo => repo.ExistsByNumberAsync(ValidNumber)).ReturnsAsync(false);
            
            // Setup 2: Mock the Qualification Repository to return an empty list, as no qualifications are specified.
            _mockQualificationRepo.Setup(repo => repo.GetByCodesAsync(It.IsAny<List<Identifier>>())).ReturnsAsync(new List<Qualification>());
            
            // Setup 3: Mock the Factory to successfully return the domain entity when called with correct parameters.
            _mockStaffMemberFactory.Setup(f => f.Create(
                ValidNumber, 
                ValidName, 
                ValidEmail, 
                It.IsAny<string>(), 
                CurrentStatus.Available, 
                It.IsAny<IEnumerable<Qualification>>()
            )).Returns(_mockStaffMember);

            // Act
            var result = await _service.CreateStaffMemberAsync(createDto);

            // Assert
            // 1. Verify the result is successful and contains the correct identifier.
            Assert.NotNull(result);
            Assert.Equal(ValidNumber, result.MecanographicNumber);
            
            // 2. Verify that the correct persistence calls were made exactly once.
            _mockStaffMemberRepo.Verify(repo => repo.AddAsync(It.IsAny<StaffMember>()), Times.Once);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Once); // Ensures transaction commit.
        }

        [Fact]
        public async Task CreateStaffMemberAsync_WhenNumberAlreadyExists_ShouldThrowArgumentException()
        {
            // Arrange
            var createDto = new StaffMemberDTO { MecanographicNumber = ValidNumber, CurrentStatus = ValidStatusString };

            // Setup: Repository confirms the Staff Member already exists.
            _mockStaffMemberRepo.Setup(repo => repo.ExistsByNumberAsync(ValidNumber)).ReturnsAsync(true);

            // Act & Assert
            // Expect an ArgumentException, as per the service implementation's business rule for duplicates.
            var ex = await Assert.ThrowsAsync<ArgumentException>(() => _service.CreateStaffMemberAsync(createDto));
            Assert.Contains($"Staff member with number '{ValidNumber}' already exists.", ex.Message);
            
            // Verify persistence calls were NEVER made because the check failed early.
            _mockStaffMemberRepo.Verify(repo => repo.AddAsync(It.IsAny<StaffMember>()), Times.Never);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Never);
        }
        
        [Theory]
        [InlineData("InvalidStatus")]
        [InlineData("999")]
        public async Task CreateStaffMemberAsync_WithInvalidStatusString_ShouldThrowArgumentException(string invalidStatus)
        {
            // Arrange
            var createDto = new StaffMemberDTO { MecanographicNumber = ValidNumber, CurrentStatus = invalidStatus };

            // Setup: Ensure repository check is passed so we hit the Enum parsing logic.
            _mockStaffMemberRepo.Setup(repo => repo.ExistsByNumberAsync(ValidNumber)).ReturnsAsync(false);

            // Act & Assert
            // Verify that the service throws an exception when the DTO status string cannot be parsed into the domain Enum.
            var ex = await Assert.ThrowsAsync<ArgumentException>(() => _service.CreateStaffMemberAsync(createDto));
            Assert.Contains($"Invalid status value '{invalidStatus}'", ex.Message);
            
            // Verify no changes were persisted.
            _mockStaffMemberRepo.Verify(repo => repo.AddAsync(It.IsAny<StaffMember>()), Times.Never);
        }

        // ---------------------------------------------------------------------
        // 2. UPDATE TESTS
        // ---------------------------------------------------------------------

        [Fact]
        public async Task UpdateStaffMemberAsync_WhenStaffMemberNotFound_ShouldReturnNull()
        {
            // Arrange
            var updateDto = new StaffMemberDTO { Name = "New Name", CurrentStatus = ValidStatusString };
            var nonExistentNumber = "XYZ9999999";

            // Setup: Repository simulates a 'not found' scenario by returning null.
            // Use default(StaffMember) to correctly handle Nullable Reference Types (NRT) for null return.
            _mockStaffMemberRepo.Setup(repo => repo.GetByNumberAsync(nonExistentNumber)).ReturnsAsync(default(StaffMember));

            // Act
            var result = await _service.UpdateStaffMemberAsync(nonExistentNumber, updateDto);

            // Assert
            // The service must return null if the entity cannot be retrieved for update.
            Assert.Null(result);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Never); // No save operation should occur.
        }

        [Fact]
        public async Task UpdateStaffMemberAsync_WithValidDetails_ShouldReturnUpdatedDTO()
        {
            // Arrange
            var staffMember = _mockStaffMember;
            var updateDto = new StaffMemberDTO 
            { 
                Name = "New Name", 
                Email = "new@email.com", 
                Phone = "999888777", 
                CurrentStatus = "OnLeave" // New status for the update
            };
            
            // Setup 1: Repository finds the existing member.
            _mockStaffMemberRepo.Setup(repo => repo.GetByNumberAsync(ValidNumber)).ReturnsAsync(staffMember);
            
            // Setup 2: Mock the Factory to process the update and return the modified entity instance.
            _mockStaffMemberFactory.Setup(f => f.Update(
                staffMember, 
                updateDto.Name, 
                updateDto.Email, 
                updateDto.Phone, 
                CurrentStatus.OnLeave // Verify correct enum conversion happened
            )).Returns(staffMember); 

            // Act
            var result = await _service.UpdateStaffMemberAsync(ValidNumber, updateDto);

            // Assert
            // 1. Verify success and that the DTO reflects the updated state.
            Assert.NotNull(result);
            Assert.Equal("New Name", result.Name);
            
            // 2. Verify persistence calls.
            _mockStaffMemberRepo.Verify(repo => repo.Update(staffMember), Times.Once); // Verify domain update was persisted.
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Once);
        }
        
        // ---------------------------------------------------------------------
        // 3. QUALIFICATION MANAGEMENT TESTS (Relationship Actions)
        // ---------------------------------------------------------------------

        [Fact]
        public async Task AddQualificationToStaffMemberAsync_WhenStaffMemberNotFound_ShouldReturnNull()
        {
            // Arrange
            string nonExistentNumber = "XYZ9999999";

            // Setup: Repository returns null when searching for the staff member.
            _mockStaffMemberRepo.Setup(repo => repo.GetByNumberAsync(nonExistentNumber)).ReturnsAsync(default(StaffMember));

            // Act
            var result = await _service.AddQualificationToStaffMemberAsync(nonExistentNumber, ValidQualCode);

            // Assert
            Assert.Null(result);
            // Verify that the Qualification repository was not accessed, and nothing was saved.
            _mockQualificationRepo.Verify(repo => repo.GetByCodeAsync(It.IsAny<Identifier>()), Times.Never);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Never);
        }

        [Fact]
        public async Task AddQualificationToStaffMemberAsync_WhenQualificationNotFound_ShouldThrowArgumentException()
        {
            // Arrange
            var staffMember = _mockStaffMember;
            var nonExistentCode = "ZZZ0000000";
            
            // Setup 1: Staff Member found.
            _mockStaffMemberRepo.Setup(repo => repo.GetByNumberAsync(ValidNumber)).ReturnsAsync(staffMember);
            
            // Setup 2: Qualification not found (returns null). Use default(Qualification) for NRT compatibility.
            _mockQualificationRepo.Setup(repo => repo.GetByCodeAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(default(Qualification));

            // Act & Assert
            // Expect an ArgumentException if the qualification entity cannot be found in the system.
            var ex = await Assert.ThrowsAsync<ArgumentException>(() => 
                _service.AddQualificationToStaffMemberAsync(ValidNumber, nonExistentCode));
            
            Assert.Contains($"Qualification with code '{nonExistentCode}' not found.", ex.Message);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Never);
        }

        [Fact]
        public async Task AddQualificationToStaffMemberAsync_WhenAlreadyHasQualification_ShouldThrowArgumentException()
        {
            // Arrange
            // Create a mock of the domain entity with loose behavior to allow method calls.
            var mockStaffMemberWithQual = new Mock<StaffMember>(MockBehavior.Loose, ValidNumber, ValidName, ValidEmail, "912345678", CurrentStatus.Available, new List<Qualification>());
            
            // Crucial Setup: Mock the domain method to return FALSE, simulating the domain rule violation (duplicate).
            mockStaffMemberWithQual.Setup(m => m.AddQualification(It.IsAny<Qualification>())).Returns(false); 

            // Setup 1: Staff Member found.
            _mockStaffMemberRepo.Setup(repo => repo.GetByNumberAsync(ValidNumber)).ReturnsAsync(mockStaffMemberWithQual.Object);
            
            // Setup 2: Qualification found.
            _mockQualificationRepo.Setup(repo => repo.GetByCodeAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(_mockQualification);

            // Act & Assert
            // Verify that the service correctly translates the domain failure (false return) into an application exception.
            var ex = await Assert.ThrowsAsync<ArgumentException>(() => 
                _service.AddQualificationToStaffMemberAsync(ValidNumber, ValidQualCode));
            
            Assert.Contains($"Staff member '{ValidNumber}' already has qualification '{ValidQualCode}'.", ex.Message);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Never);
        }
        
        [Fact]
        public async Task AddQualificationToStaffMemberAsync_WithValidQualification_ShouldUpdateAndReturnDTO()
        {
            // Arrange
            // Setup a mock entity to return true from the domain method (successful addition).
            var mockStaffMemberToAdd = new Mock<StaffMember>(MockBehavior.Loose, ValidNumber, ValidName, ValidEmail, "912345678", CurrentStatus.Available, new List<Qualification>());
            mockStaffMemberToAdd.Setup(m => m.AddQualification(It.IsAny<Qualification>())).Returns(true); 

            // Setup 1: Staff Member found.
            _mockStaffMemberRepo.Setup(repo => repo.GetByNumberAsync(ValidNumber)).ReturnsAsync(mockStaffMemberToAdd.Object);
            
            // Setup 2: Qualification found.
            _mockQualificationRepo.Setup(repo => repo.GetByCodeAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(_mockQualification);

            // Act
            var result = await _service.AddQualificationToStaffMemberAsync(ValidNumber, ValidQualCode);
            
            // Assert
            Assert.NotNull(result);
            
            // Verify persistence calls (Update and CompleteAsync)
            _mockStaffMemberRepo.Verify(repo => repo.Update(mockStaffMemberToAdd.Object), Times.Once);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Once);
        }

        [Fact]
        public async Task RemoveQualificationFromStaffMemberAsync_WhenQualificationNotFound_ShouldThrowArgumentException()
        {
            // Arrange
            var nonExistentCode = "ZZZ0000000";
            
            // Setup 1: Staff Member found.
            _mockStaffMemberRepo.Setup(repo => repo.GetByNumberAsync(ValidNumber)).ReturnsAsync(_mockStaffMember);
            
            // Setup 2: Qualification not found (returns null). Use default(Qualification).
            _mockQualificationRepo.Setup(repo => repo.GetByCodeAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(default(Qualification));

            // Act & Assert
            // Expect exception because the qualification to be removed does not exist in the system.
            var ex = await Assert.ThrowsAsync<ArgumentException>(() => 
                _service.RemoveQualificationFromStaffMemberAsync(ValidNumber, nonExistentCode));
            
            Assert.Contains($"Qualification with code '{nonExistentCode}' not found.", ex.Message);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Never);
        }

        [Fact]
        public async Task RemoveQualificationFromStaffMemberAsync_WhenQualificationNotHeld_ShouldThrowArgumentException()
        {
            // Arrange
            var mockStaffMemberNoQual = new Mock<StaffMember>(MockBehavior.Loose, ValidNumber, ValidName, ValidEmail, "912345678", CurrentStatus.Available, new List<Qualification>());
            
            // Crucial Setup: Mock the domain method to return false, simulating the domain rule violation (item not found in collection).
            mockStaffMemberNoQual.Setup(m => m.RemoveQualification(It.IsAny<Qualification>())).Returns(false); 

            // Setup 1: Staff Member found.
            _mockStaffMemberRepo.Setup(repo => repo.GetByNumberAsync(ValidNumber)).ReturnsAsync(mockStaffMemberNoQual.Object);
            
            // Setup 2: Qualification found.
            _mockQualificationRepo.Setup(repo => repo.GetByCodeAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(_mockQualification);

            // Act & Assert
            // Verify the service correctly translates the domain failure (false return) into an application exception.
            var ex = await Assert.ThrowsAsync<ArgumentException>(() => 
                _service.RemoveQualificationFromStaffMemberAsync(ValidNumber, ValidQualCode));
            
            Assert.Contains($"Staff member '{ValidNumber}' does not have qualification '{ValidQualCode}'.", ex.Message);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Never);
        }
    }
}