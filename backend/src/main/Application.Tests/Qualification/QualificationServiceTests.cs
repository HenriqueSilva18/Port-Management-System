/*using Application.DTO.Qualification;
using Application.Services.Qualification;
using DataModel.UnitOfWork;
using Domain.Factory.Qualification;
using Domain.IRepository.Qualification;
using Domain.Model.Qualification;
using Domain.Model.Shared;
using Moq;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Application.Tests.Qualification
{
    public class QualificationServiceTests
    {
        // Mocks
        private readonly Mock<IUnitOfWork> _mockUnitOfWork;
        private readonly Mock<IQualificationRepository> _mockQualificationRepo;
        private readonly Mock<IQualificationFactory> _mockQualificationFactory;

        // System Under Test (SUT)
        private readonly QualificationService _service;

        public QualificationServiceTests()
        {
            _mockUnitOfWork = new Mock<IUnitOfWork>();
            _mockQualificationRepo = new Mock<IQualificationRepository>();
            _mockQualificationFactory = new Mock<IQualificationFactory>();

            // Configurar UnitOfWork para devolver o repositório mockado
            _mockUnitOfWork.Setup(uow => uow.QualificationRepository)
                .Returns(_mockQualificationRepo.Object);

            // Instanciar o SUT
            _service = new QualificationService(
                _mockUnitOfWork.Object,
                _mockQualificationRepo.Object,
                _mockQualificationFactory.Object
            );
        }

        // ===== TEST 1: CreateQualificationAsync (Sucesso) =====
        [Fact]
        public async Task CreateQualificationAsync_WithValidData_ShouldReturnDTO()
        {
            // Arrange
            var inputDto = new NameQualificationDTO
            {
                Name = "Marine Engineering"
            };

            var qualification = new Domain.Model.Qualification.Qualification(
                new Identifier("QUA0000002"),
                inputDto.Name
            );

            _mockQualificationRepo.Setup(r => r.GetLastQualificationIdAsync())
                .ReturnsAsync(new Identifier("QUA0000001"));
            _mockQualificationRepo.Setup(r => r.ExistsByNameAsync(inputDto.Name))
                .ReturnsAsync(false);
            _mockQualificationFactory.Setup(f => f.Create(
                It.Is<Identifier>(id => id.Value == "QUA0000002"),
                inputDto.Name))
                .Returns(qualification);

            // Act
            var resultDto = await _service.CreateQualificationAsync(inputDto);

            // Assert
            Assert.NotNull(resultDto);
            Assert.Equal("QUA0000002", resultDto.Code);
            Assert.Equal("Marine Engineering", resultDto.Name);
            _mockQualificationRepo.Verify(r => r.AddAsync(qualification), Times.Once);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Once);
        }

        // ===== TEST 2: CreateQualificationAsync (Falha - Nome duplicado) =====
        [Fact]
        public async Task CreateQualificationAsync_WithExistingName_ShouldThrowArgumentException()
        {
            // Arrange
            var inputDto = new NameQualificationDTO { Name = "Existing Qualification" };
            _mockQualificationRepo.Setup(r => r.ExistsByNameAsync(inputDto.Name))
                .ReturnsAsync(true);

            // Act & Assert
            var ex = await Assert.ThrowsAsync<ArgumentException>(() =>
                _service.CreateQualificationAsync(inputDto));

            Assert.Contains("already exists", ex.Message);
            _mockQualificationRepo.Verify(r => r.AddAsync(It.IsAny<Domain.Model.Qualification.Qualification>()), Times.Never);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Never);
        }

        // ===== TEST 3: UpdateQualificationAsync (Sucesso) =====
        [Fact]
        public async Task UpdateQualificationAsync_WithValidData_ShouldReturnDTO()
        {
            // Arrange
            string code = "QUA0000001";
            var inputDto = new NameQualificationDTO { Name = "Updated Marine Engineering" };

            var existingQualification = new Domain.Model.Qualification.Qualification(
                new Identifier(code),
                "Marine Engineering"
            );

            _mockQualificationRepo.Setup(r => r.GetByCodeAsync(It.Is<Identifier>(id => id.Value == code)))
                .ReturnsAsync(existingQualification);
            _mockQualificationRepo.Setup(r => r.ExistsByNameAsync(inputDto.Name))
                .ReturnsAsync(false);

            // Act
            var resultDto = await _service.UpdateQualificationAsync(code, inputDto);

            // Assert
            Assert.NotNull(resultDto);
            Assert.Equal(code, resultDto.Code);
            Assert.Equal("Updated Marine Engineering", resultDto.Name);
            _mockQualificationRepo.Verify(r => r.Update(existingQualification), Times.Once);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Once);
        }

        // ===== TEST 4: UpdateQualificationAsync (Falha - Não encontrado) =====
        [Fact]
        public async Task UpdateQualificationAsync_WhenNotFound_ShouldReturnNull()
        {
            // Arrange
            string nonExistentCode = "QUA9999999";
            var inputDto = new NameQualificationDTO { Name = "Updated Name" };

            _mockQualificationRepo.Setup(r => r.GetByCodeAsync(It.Is<Identifier>(id => id.Value == nonExistentCode)))
                .ReturnsAsync((Domain.Model.Qualification.Qualification?)null);

            // Act
            var result = await _service.UpdateQualificationAsync(nonExistentCode, inputDto);

            // Assert
            Assert.Null(result);
            _mockQualificationRepo.Verify(r => r.Update(It.IsAny<Domain.Model.Qualification.Qualification>()), Times.Never);
        }

        // ===== TEST 5: UpdateQualificationAsync (Falha - Nome duplicado) =====
        [Fact]
        public async Task UpdateQualificationAsync_WithExistingName_ShouldThrowArgumentException()
        {
            // Arrange
            string code = "QUA0000001";
            var inputDto = new NameQualificationDTO { Name = "Duplicate Name" };

            var existingQualification = new Domain.Model.Qualification.Qualification(
                new Identifier(code),
                "Marine Engineering"
            );

            _mockQualificationRepo.Setup(r => r.GetByCodeAsync(It.IsAny<Identifier>()))
                .ReturnsAsync(existingQualification);
            _mockQualificationRepo.Setup(r => r.ExistsByNameAsync(inputDto.Name))
                .ReturnsAsync(true);

            // Act & Assert
            var ex = await Assert.ThrowsAsync<ArgumentException>(() =>
                _service.UpdateQualificationAsync(code, inputDto));

            Assert.Contains("already exists", ex.Message);
            _mockQualificationRepo.Verify(r => r.Update(It.IsAny<Domain.Model.Qualification.Qualification>()), Times.Never);
        }

        // ===== TEST 6: GetQualificationByCodeAsync (Sucesso) =====
        [Fact]
        public async Task GetQualificationByCodeAsync_WithValidCode_ShouldReturnDTO()
        {
            // Arrange
            string code = "QUA0000001";
            var qualification = new Domain.Model.Qualification.Qualification(
                new Identifier(code),
                "Marine Engineering"
            );

            _mockQualificationRepo.Setup(r => r.GetByCodeAsync(It.Is<Identifier>(id => id.Value == code)))
                .ReturnsAsync(qualification);

            // Act
            var result = await _service.GetQualificationByCodeAsync(code);

            // Assert
            Assert.NotNull(result);
            Assert.Equal("Marine Engineering", result.Name);
        }

        // ===== TEST 7: GetQualificationByCodeAsync (Falha - ID inválido) =====
        [Fact]
        public async Task GetQualificationByCodeAsync_WithInvalidCode_ShouldReturnNull()
        {
            // Arrange
            string invalidCode = "INVALID";

            // Act
            var result = await _service.GetQualificationByCodeAsync(invalidCode);

            // Assert
            Assert.Null(result);
        }

        // ===== TEST 8: DeleteQualificationAsync (Sucesso) =====
        [Fact]
        public async Task DeleteQualificationAsync_WithValidCode_ShouldReturnTrue()
        {
            // Arrange
            string code = "QUA0000001";
            var qualification = new Domain.Model.Qualification.Qualification(
                new Identifier(code),
                "Marine Engineering"
            );

            _mockQualificationRepo.Setup(r => r.GetByCodeAsync(It.Is<Identifier>(id => id.Value == code)))
                .ReturnsAsync(qualification);

            // Act
            var result = await _service.DeleteQualificationAsync(code);

            // Assert
            Assert.True(result);
            _mockQualificationRepo.Verify(r => r.Delete(qualification), Times.Once);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Once);
        }

        // ===== TEST 9: DeleteQualificationAsync (Falha - Não encontrado) =====
        [Fact]
        public async Task DeleteQualificationAsync_WhenNotFound_ShouldReturnFalse()
        {
            // Arrange
            string nonExistentCode = "QUA9999999";
            _mockQualificationRepo.Setup(r => r.GetByCodeAsync(It.IsAny<Identifier>()))
                .ReturnsAsync((Domain.Model.Qualification.Qualification?)null);

            // Act
            var result = await _service.DeleteQualificationAsync(nonExistentCode);

            // Assert
            Assert.False(result);
            _mockQualificationRepo.Verify(r => r.Delete(It.IsAny<Domain.Model.Qualification.Qualification>()), Times.Never);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Never);
        }
    }
}
*/