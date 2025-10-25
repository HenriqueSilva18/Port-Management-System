/*using Application.DTO.HumanResource;
using Application.DTO.Qualification;
using Application.Services.HumanResource;
using DataModel.UnitOfWork;
using Domain.Factory.HumanResource;
using Domain.IRepository.HumanResource;
using Domain.IRepository.Qualification;
using Domain.Model.HumanResource;
using Domain.Model.Qualification;
using Domain.Model.Shared;
using Moq;
using Xunit;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace Application.Tests.HumanResource
{
    public class StaffMemberServiceTests
    {
        // Mocks for dependencies
        private readonly Mock<IUnitOfWork> _mockUnitOfWork;
        private readonly Mock<IStaffMemberRepository> _mockStaffMemberRepo;
        private readonly Mock<IQualificationRepository> _mockQualificationRepo;
        private readonly Mock<IStaffMemberFactory> _mockStaffMemberFactory;
        
        // The System Under Test (SUT)
        private readonly StaffMemberService _service;

        // Constants
        private const string ValidNumber = "ABC1234567";
        private const string ValidName = "Joana Silva";
        private const string ValidEmail = "joana.silva@port.com";
        private const string ValidStatusString = "Available";
        private const string ValidQualCode = "OPE1234567";

        // Domain Model entities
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
            _mockQualification = new Qualification(new Identifier(ValidQualCode), "Senior Operator");
            
            // CORRIGIDO: Usando a string ValidNumber no construtor da entidade de Domínio.
            _mockStaffMember = new StaffMember(
                ValidNumber, ValidName, ValidEmail, "912345678", CurrentStatus.Available, new List<Qualification>()
            );

            // Instantiate the service (SUT)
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
            
            _mockStaffMemberRepo.Setup(repo => repo.ExistsByNumberAsync(ValidNumber)).ReturnsAsync(false);
            
            // MockQualificationRepo está correto (espera List<Identifier>)
            _mockQualificationRepo.Setup(repo => repo.GetByCodesAsync(It.IsAny<List<Identifier>>())).ReturnsAsync(new List<Qualification>());
            
            // MockFactory está correto (espera string para number)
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
            Assert.NotNull(result);
            Assert.Equal(ValidNumber, result.MecanographicNumber);
            
            _mockStaffMemberRepo.Verify(repo => repo.AddAsync(It.IsAny<StaffMember>()), Times.Once);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Once); 
        }

        [Fact]
        public async Task CreateStaffMemberAsync_WhenNumberAlreadyExists_ShouldThrowArgumentException()
        {
            // Arrange
            var createDto = new StaffMemberDTO { MecanographicNumber = ValidNumber, CurrentStatus = ValidStatusString };
            _mockStaffMemberRepo.Setup(repo => repo.ExistsByNumberAsync(ValidNumber)).ReturnsAsync(true);

            // Act & Assert
            var ex = await Assert.ThrowsAsync<ArgumentException>(() => _service.CreateStaffMemberAsync(createDto));
            Assert.Contains($"Staff member with number '{ValidNumber}' already exists.", ex.Message);
            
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
            _mockStaffMemberRepo.Setup(repo => repo.ExistsByNumberAsync(ValidNumber)).ReturnsAsync(false);

            // Act & Assert
            var ex = await Assert.ThrowsAsync<ArgumentException>(() => _service.CreateStaffMemberAsync(createDto));
            Assert.Contains($"Invalid status value '{invalidStatus}'", ex.Message);
            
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
            _mockStaffMemberRepo.Setup(repo => repo.GetByNumberAsync(nonExistentNumber)).ReturnsAsync(default(StaffMember));

            // Act
            var result = await _service.UpdateStaffMemberAsync(nonExistentNumber, updateDto);

            // Assert
            Assert.Null(result);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Never);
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
                CurrentStatus = "OnLeave" 
            };
            
            _mockStaffMemberRepo.Setup(repo => repo.GetByNumberAsync(ValidNumber)).ReturnsAsync(staffMember);
            
            // Factory setup está correto (espera string para phone e enum para status)
            _mockStaffMemberFactory.Setup(f => f.Update(
                staffMember, 
                updateDto.Name, 
                updateDto.Email, 
                updateDto.Phone, 
                CurrentStatus.OnLeave
            )).Returns(staffMember); 

            // Act
            var result = await _service.UpdateStaffMemberAsync(ValidNumber, updateDto);

            // Assert
            Assert.NotNull(result);
            Assert.Equal("New Name", result.Name);
            
            _mockStaffMemberRepo.Verify(repo => repo.Update(staffMember), Times.Once); 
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
            _mockStaffMemberRepo.Setup(repo => repo.GetByNumberAsync(nonExistentNumber)).ReturnsAsync(default(StaffMember));

            // Act
            var result = await _service.AddQualificationToStaffMemberAsync(nonExistentNumber, ValidQualCode);

            // Assert
            Assert.Null(result);
            _mockQualificationRepo.Verify(repo => repo.GetByCodeAsync(It.IsAny<Identifier>()), Times.Never);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Never);
        }

        [Fact]
        public async Task AddQualificationToStaffMemberAsync_WhenQualificationNotFound_ShouldThrowArgumentException()
        {
            // Arrange
            var staffMember = _mockStaffMember;
            var nonExistentCode = "ZZZ0000000";
            
            _mockStaffMemberRepo.Setup(repo => repo.GetByNumberAsync(ValidNumber)).ReturnsAsync(staffMember);
            
            // MockQualificationRepo está correto (espera Identifier)
            _mockQualificationRepo.Setup(repo => repo.GetByCodeAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(default(Qualification));

            // Act & Assert
            var ex = await Assert.ThrowsAsync<ArgumentException>(() => 
                _service.AddQualificationToStaffMemberAsync(ValidNumber, nonExistentCode));
            
            Assert.Contains($"Qualification with code '{nonExistentCode}' not found.", ex.Message);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Never);
        }

        [Fact]
        public async Task AddQualificationToStaffMemberAsync_WhenAlreadyHasQualification_ShouldThrowArgumentException()
        {
            // Arrange
            // Usa o construtor correto (string ID)
            var mockStaffMemberWithQual = new Mock<StaffMember>(MockBehavior.Loose, ValidNumber, ValidName, ValidEmail, "912345678", CurrentStatus.Available, new List<Qualification>());
            
            // Crucial Setup: Mock the domain method to return FALSE
            mockStaffMemberWithQual.Setup(m => m.AddQualification(It.IsAny<Qualification>())).Returns(false); 

            _mockStaffMemberRepo.Setup(repo => repo.GetByNumberAsync(ValidNumber)).ReturnsAsync(mockStaffMemberWithQual.Object);
            
            _mockQualificationRepo.Setup(repo => repo.GetByCodeAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(_mockQualification);

            // Act & Assert
            var ex = await Assert.ThrowsAsync<ArgumentException>(() => 
                _service.AddQualificationToStaffMemberAsync(ValidNumber, ValidQualCode));
            
            Assert.Contains($"Staff member '{ValidNumber}' already has qualification '{ValidQualCode}'.", ex.Message);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Never);
        }
        
        [Fact]
        public async Task AddQualificationToStaffMemberAsync_WithValidQualification_ShouldUpdateAndReturnDTO()
        {
            // Arrange
            // Usa o construtor correto (string ID)
            var mockStaffMemberToAdd = new Mock<StaffMember>(MockBehavior.Loose, ValidNumber, ValidName, ValidEmail, "912345678", CurrentStatus.Available, new List<Qualification>());
            mockStaffMemberToAdd.Setup(m => m.AddQualification(It.IsAny<Qualification>())).Returns(true); 

            _mockStaffMemberRepo.Setup(repo => repo.GetByNumberAsync(ValidNumber)).ReturnsAsync(mockStaffMemberToAdd.Object);
            
            _mockQualificationRepo.Setup(repo => repo.GetByCodeAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(_mockQualification);

            // Act
            var result = await _service.AddQualificationToStaffMemberAsync(ValidNumber, ValidQualCode);
            
            // Assert
            Assert.NotNull(result);
            
            _mockStaffMemberRepo.Verify(repo => repo.Update(mockStaffMemberToAdd.Object), Times.Once);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Once);
        }

        [Fact]
        public async Task RemoveQualificationFromStaffMemberAsync_WhenQualificationNotFound_ShouldThrowArgumentException()
        {
            // Arrange
            var nonExistentCode = "ZZZ0000000";
            
            _mockStaffMemberRepo.Setup(repo => repo.GetByNumberAsync(ValidNumber)).ReturnsAsync(_mockStaffMember);
            
            _mockQualificationRepo.Setup(repo => repo.GetByCodeAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(default(Qualification));

            // Act & Assert
            var ex = await Assert.ThrowsAsync<ArgumentException>(() => 
                _service.RemoveQualificationFromStaffMemberAsync(ValidNumber, nonExistentCode));
            
            Assert.Contains($"Qualification with code '{nonExistentCode}' not found.", ex.Message);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Never);
        }

        [Fact]
        public async Task RemoveQualificationFromStaffMemberAsync_WhenQualificationNotHeld_ShouldThrowArgumentException()
        {
            // Arrange
            // Usa o construtor correto (string ID)
            var mockStaffMemberNoQual = new Mock<StaffMember>(MockBehavior.Loose, ValidNumber, ValidName, ValidEmail, "912345678", CurrentStatus.Available, new List<Qualification>());
            
            // Crucial Setup: Mock the domain method to return false
            mockStaffMemberNoQual.Setup(m => m.RemoveQualification(It.IsAny<Qualification>())).Returns(false); 

            _mockStaffMemberRepo.Setup(repo => repo.GetByNumberAsync(ValidNumber)).ReturnsAsync(mockStaffMemberNoQual.Object);
            
            _mockQualificationRepo.Setup(repo => repo.GetByCodeAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(_mockQualification);

            // Act & Assert
            var ex = await Assert.ThrowsAsync<ArgumentException>(() => 
                _service.RemoveQualificationFromStaffMemberAsync(ValidNumber, ValidQualCode));
            
            Assert.Contains($"Staff member '{ValidNumber}' does not have qualification '{ValidQualCode}'.", ex.Message);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Never);
        }
    }
}*/