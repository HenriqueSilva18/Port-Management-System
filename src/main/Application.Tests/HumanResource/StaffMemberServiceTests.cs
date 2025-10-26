namespace Application.Tests.HumanResource
{
    using Application.Services.HumanResource;
    using Application.DTO.HumanResource;
    using Domain.IRepository.HumanResource;
    using Domain.IRepository.Qualification;
    using Domain.Factory.HumanResource;
    using Domain.Factory.Qualification;
    using Domain.Model.HumanResource;
    using Domain.Model.Qualification;
    using Domain.Model.Shared;
    using DataModel.UnitOfWork; // IUnitOfWork
    using Moq;
    using Xunit;
    using System.Collections.Generic;
    using System.Linq;
    using System.Threading.Tasks;

    public class StaffMemberServiceTests
    {
        private readonly Mock<IStaffMemberRepository> _mockStaffMemberRepo;
        private readonly Mock<IQualificationRepository> _mockQualificationRepo;
        private readonly Mock<IStaffMemberFactory> _mockStaffMemberFactory;
        private readonly Mock<IQualificationFactory> _mockQualificationFactory;
        private readonly Mock<IUnitOfWork> _mockUnitOfWork;

        private readonly StaffMemberService _service;

        private readonly string ValidNumber = "ABC1234567";
        private readonly StaffMemberDTO ValidStaffDTO;
        private readonly Qualification ValidDomainQualification;
        private readonly Identifier ValidQualificationIdentifier;
        private readonly Identifier ValidStaffIdentifier;

        public StaffMemberServiceTests()
        {
            // Mocks
            _mockStaffMemberRepo = new Mock<IStaffMemberRepository>();
            _mockQualificationRepo = new Mock<IQualificationRepository>();
            _mockStaffMemberFactory = new Mock<IStaffMemberFactory>();
            _mockQualificationFactory = new Mock<IQualificationFactory>();
            _mockUnitOfWork = new Mock<IUnitOfWork>();

            // UoW: simular persistência bem-sucedida
            _mockUnitOfWork.Setup(u => u.CompleteAsync()).ReturnsAsync(1);

            // Repositório: garantir Tasks concluídas para métodos async void-like
            _mockStaffMemberRepo.Setup(r => r.AddAsync(It.IsAny<StaffMember>()))
                .Returns(Task.CompletedTask);
            _mockStaffMemberRepo.Setup(r => r.Update(It.IsAny<StaffMember>()))
                .Returns(Task.CompletedTask);
            _mockStaffMemberRepo.Setup(r => r.Delete(It.IsAny<StaffMember>()))
                .Returns(Task.CompletedTask);

            // Factory.Update: aplicar alterações e devolver a MESMA entidade
            _mockStaffMemberFactory
                .Setup(f => f.Update(
                    It.IsAny<StaffMember>(),
                    It.IsAny<string>(),
                    It.IsAny<string>(),
                    It.IsAny<string>(),
                    It.IsAny<CurrentStatus>()))
                .Returns((StaffMember s, string name, string email, string phone, CurrentStatus status) =>
                {
                    s.UpdateDetails(name, email, phone, status);
                    return s;
                });

            // Service sob teste
            _service = new StaffMemberService(
                _mockStaffMemberRepo.Object,
                _mockQualificationRepo.Object,
                _mockStaffMemberFactory.Object,
                _mockQualificationFactory.Object,
                _mockUnitOfWork.Object
            );

            // Dados comuns
            ValidStaffIdentifier = new Identifier(ValidNumber);
            ValidQualificationIdentifier = new Identifier("OPE1234567");

            ValidStaffDTO = new StaffMemberDTO
            {
                MecanographicNumber = ValidNumber,
                Name = "Joana Silva",
                Email = "joana.silva@port.com",
                Phone = "912345678",
                CurrentStatus = "Available",
                Qualifications = new List<Application.DTO.Qualification.QualificationDTO>()
            };

            ValidDomainQualification = new Qualification(ValidQualificationIdentifier, "Heavy Equipment Operator");
        }

        // ---------------------------
        // Helpers
        // ---------------------------
        private StaffMemberDTO CopyAndModifyDTO(StaffMemberDTO original, string? newStatus = null, string? newName = null)
        {
            return new StaffMemberDTO
            {
                MecanographicNumber = original.MecanographicNumber,
                Name = newName ?? original.Name,
                Email = original.Email,
                Phone = original.Phone,
                CurrentStatus = newStatus ?? original.CurrentStatus,
                Qualifications = original.Qualifications?.Select(q =>
                    new Application.DTO.Qualification.QualificationDTO { Code = q.Code, Name = q.Name }
                ).ToList() ?? new List<Application.DTO.Qualification.QualificationDTO>()
            };
        }

        // ---------------------------
        // CREATE
        // ---------------------------
        [Fact]
        public async Task CreateStaffMemberAsync_WithValidDetails_ShouldReturnDTO()
        {
            // Arrange
            var staffMember = new StaffMember(
                ValidNumber,
                ValidStaffDTO.Name,
                ValidStaffDTO.Email,
                ValidStaffDTO.Phone,
                CurrentStatus.Available,
                new List<Qualification>());

            _mockStaffMemberRepo.Setup(r => r.ExistsByNumberAsync(ValidStaffIdentifier))
                .ReturnsAsync(false);

            _mockStaffMemberFactory.Setup(f => f.Create(
                ValidNumber,
                It.IsAny<string>(),
                It.IsAny<string>(),
                It.IsAny<string>(),
                CurrentStatus.Available,
                It.IsAny<IEnumerable<Qualification>>()
            )).Returns(staffMember);

            // Act
            var result = await _service.CreateStaffMemberAsync(ValidStaffDTO);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(ValidNumber, result.MecanographicNumber);
            _mockStaffMemberRepo.Verify(r => r.AddAsync(staffMember), Times.Once);
            _mockUnitOfWork.Verify(u => u.CompleteAsync(), Times.Once);
        }

        [Fact]
        public async Task CreateStaffMemberAsync_WithInvalidStatusString_ShouldThrowArgumentException()
        {
            // Arrange
            var invalidDTO = CopyAndModifyDTO(ValidStaffDTO, newStatus: "NonExistentStatus");

            // Act & Assert
            await Assert.ThrowsAsync<System.ArgumentException>(() =>
                _service.CreateStaffMemberAsync(invalidDTO));

            _mockUnitOfWork.Verify(u => u.CompleteAsync(), Times.Never);
        }

        // ---------------------------
        // UPDATE
        // ---------------------------
        [Fact]
        public async Task UpdateStaffMemberAsync_WithValidDetails_ShouldReturnUpdatedDTO()
        {
            // Arrange
            var originalStaff = new StaffMember(
                ValidNumber, "Old Name", "old@port.com", "111111111",
                CurrentStatus.Available, new List<Qualification>());

            var updatedDTO = CopyAndModifyDTO(ValidStaffDTO, newStatus: "OnLeave", newName: "New Name");

            _mockStaffMemberRepo.Setup(r => r.GetByNumberAsync(ValidStaffIdentifier))
                .ReturnsAsync(originalStaff);

            // Act
            var result = await _service.UpdateStaffMemberAsync(ValidNumber, updatedDTO);

            // Assert
            Assert.NotNull(result);
            Assert.Equal("New Name", originalStaff.Name);
            Assert.Equal(CurrentStatus.OnLeave, originalStaff.CurrentStatus);

            _mockStaffMemberRepo.Verify(r => r.Update(originalStaff), Times.Once);
            _mockUnitOfWork.Verify(u => u.CompleteAsync(), Times.Once);
        }

        // ---------------------------
        // QUALIFICATIONS
        // ---------------------------
        [Fact]
        public async Task AddQualificationToStaffMemberAsync_ShouldCallAddQualificationAndRepoUpdate()
        {
            // Arrange
            var staffMemberMock = new Moq.Mock<StaffMember>(
                ValidNumber, "Name", "email@test.com", "123456789",
                CurrentStatus.Available, new List<Qualification>())
            { CallBase = true };

            _mockStaffMemberRepo.Setup(r => r.GetByNumberAsync(ValidStaffIdentifier))
                .ReturnsAsync(staffMemberMock.Object);

            _mockQualificationRepo.Setup(r => r.GetByCodeAsync(ValidQualificationIdentifier))
                .ReturnsAsync(ValidDomainQualification);

            staffMemberMock.Setup(s => s.AddQualification(ValidDomainQualification))
                .Returns(true);

            // Act
            var result = await _service.AddQualificationToStaffMemberAsync(ValidNumber, ValidQualificationIdentifier.Value);

            // Assert
            Assert.NotNull(result);
            staffMemberMock.Verify(s => s.AddQualification(ValidDomainQualification), Times.Once);
            _mockStaffMemberRepo.Verify(r => r.Update(staffMemberMock.Object), Times.Once);
            _mockUnitOfWork.Verify(u => u.CompleteAsync(), Times.Once);
        }

        [Fact]
        public async Task RemoveQualificationFromStaffMemberAsync_ShouldCallRemoveQualificationAndRepoUpdate()
        {
            // Arrange
            var staffMemberMock = new Moq.Mock<StaffMember>(
                ValidNumber, "Name", "email@test.com", "123456789",
                CurrentStatus.Available, new List<Qualification> { ValidDomainQualification })
            { CallBase = true };

            _mockStaffMemberRepo.Setup(r => r.GetByNumberAsync(ValidStaffIdentifier))
                .ReturnsAsync(staffMemberMock.Object);

            _mockQualificationRepo.Setup(r => r.GetByCodeAsync(ValidQualificationIdentifier))
                .ReturnsAsync(ValidDomainQualification);

            staffMemberMock.Setup(s => s.RemoveQualification(ValidDomainQualification))
                .Returns(true);

            // Act
            var result = await _service.RemoveQualificationFromStaffMemberAsync(ValidNumber, ValidQualificationIdentifier.Value);

            // Assert
            Assert.NotNull(result);
            staffMemberMock.Verify(s => s.RemoveQualification(ValidDomainQualification), Times.Once);
            _mockStaffMemberRepo.Verify(r => r.Update(staffMemberMock.Object), Times.Once);
            _mockUnitOfWork.Verify(u => u.CompleteAsync(), Times.Once);
        }
    }
}
