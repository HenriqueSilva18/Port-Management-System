/*using Application.DTO.StorageArea;
using Application.Services.StorageArea;
using Application.Utils;
using Domain.Factory.StorageArea;
using Domain.IRepository.StorageArea;
using Domain.Model.StorageArea;
using Domain.Model.Shared;
using DataModel.UnitOfWork;
using Moq;
using System.Collections.Generic;
using System.Threading.Tasks;
using Xunit;
using System;

namespace Application.Tests.StorageArea
{
    public class StorageAreaServiceTests
    {
        // Mocks para as dependências
        private readonly Mock<IUnitOfWork> _mockUnitOfWork;
        private readonly Mock<IStorageAreaRepository> _mockStorageAreaRepo;
        private readonly Mock<IStorageAreaFactory> _mockStorageAreaFactory;
        
        // System Under Test (SUT)
        private readonly StorageAreaService _service;

        // O construtor é executado antes de cada teste para configurar os mocks
        public StorageAreaServiceTests()
        {
            _mockUnitOfWork = new Mock<IUnitOfWork>();
            _mockStorageAreaRepo = new Mock<IStorageAreaRepository>();
            _mockStorageAreaFactory = new Mock<IStorageAreaFactory>();

            // Instancia o serviço (SUT) com as dependências mockadas
            _service = new StorageAreaService(
                _mockStorageAreaRepo.Object,
                _mockStorageAreaFactory.Object,
                _mockUnitOfWork.Object
            );
        }

        // Teste para criação com sucesso
        [Fact]
        public async Task CreateStorageAreaAsync_WithValidDTO_ShouldReturnDTO()
        {
            // Arrange
            var dto = new NoIdStorageAreaDTO
            {
                Name = "Test Yard",
                Location = "Location A",
                Type = "Yard",
                MaximumCapacityTEUs = 1000,
                CurrentOccupancyTEUs = 0
            };

            var expectedIdValue = "STO0000001";
            var expectedId = new Identifier(expectedIdValue);
            
            // Criamos uma instância real do Domain object porque o factory fá-lo-ia
            var storageArea = new Domain.Model.StorageArea.StorageArea(
                expectedIdValue,
                dto.Location,
                dto.Name,
                (StorageAreaType)Enum.Parse(typeof(StorageAreaType), dto.Type, true),
                dto.MaximumCapacityTEUs
            );

            // Setup: O repositório não encontra nenhum ID anterior (retorna null)
            _mockStorageAreaRepo.Setup(repo => repo.GetLastStorageAreaIdAsync())
                .ReturnsAsync((Identifier?)null);

            // Setup: O factory cria e retorna o nosso objeto de domínio
            _mockStorageAreaFactory.Setup(f => f.NewStorageArea(
                    It.Is<Identifier>(id => id.Value == expectedIdValue),
                    dto.Name,
                    dto.Location,
                    dto.Type,
                    dto.MaximumCapacityTEUs))
                .Returns(storageArea);

            // Act
            var result = await _service.CreateStorageAreaAsync(dto);

            // Assert
            // Verifica se o DTO foi retornado e tem os dados corretos
            Assert.NotNull(result);
            Assert.Equal(expectedIdValue, result.Id);
            Assert.Equal(dto.Name, result.Name);

            // Verifica se o método Add do repositório foi chamado uma vez
            _mockStorageAreaRepo.Verify(repo => repo.Add(It.IsAny<Domain.Model.StorageArea.StorageArea>()), Times.Once);
            
            // Verifica se o CompleteAsync (Save) do UnitOfWork foi chamado uma vez
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Once);
        }

        // Teste para criação com ocupação inválida (maior que a capacidade)
        [Fact]
        public async Task CreateStorageAreaAsync_WithOccupancyExceedingCapacity_ShouldThrowArgumentException()
        {
            // Arrange
            var dto = new NoIdStorageAreaDTO
            {
                Name = "Invalid Yard",
                Location = "Location B",
                Type = "Yard",
                MaximumCapacityTEUs = 100,
                CurrentOccupancyTEUs = 101 // Inválido
            };

            var expectedIdValue = "STO0000001";
            
            var storageArea = new Domain.Model.StorageArea.StorageArea(
                expectedIdValue,
                dto.Location,
                dto.Name,
                StorageAreaType.Yard,
                dto.MaximumCapacityTEUs // Capacidade é 100
            );

            _mockStorageAreaRepo.Setup(repo => repo.GetLastStorageAreaIdAsync())
                .ReturnsAsync((Identifier?)null);
            
            _mockStorageAreaFactory.Setup(f => f.NewStorageArea(
                    It.IsAny<Identifier>(), dto.Name, dto.Location, dto.Type, dto.MaximumCapacityTEUs))
                .Returns(storageArea);
            
            // Act & Assert
            // O serviço deve lançar uma ArgumentException porque a lógica de negócio (UpdateOccupancy) falha
            var ex = await Assert.ThrowsAsync<ArgumentException>(() => _service.CreateStorageAreaAsync(dto));
            
            Assert.Equal("Occupancy cannot exceed maximum capacity.", ex.Message);

            // Verifica se Add e CompleteAsync NUNCA foram chamados
            _mockStorageAreaRepo.Verify(repo => repo.Add(It.IsAny<Domain.Model.StorageArea.StorageArea>()), Times.Never);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Never);
        }

        // Teste para obter um ID que não existe
        [Fact]
        public async Task GetStorageAreaByIdAsync_WhenNotFound_ShouldReturnNull()
        {
            // Arrange
            string nonExistentId = "STO9999999";

            // Setup: O repositório retorna null (não encontrado)
            _mockStorageAreaRepo.Setup(repo => repo.GetById(nonExistentId))
                .Returns((Domain.Model.StorageArea.StorageArea?)null);

            // Act
            var result = await _service.GetStorageAreaByIdAsync(nonExistentId);

            // Assert
            Assert.Null(result);
        }

        // Teste para obter um ID que existe
        [Fact]
        public async Task GetStorageAreaByIdAsync_WhenFound_ShouldReturnDTO()
        {
            // Arrange
            string existingId = "STO1234567";
            var storageArea = new Domain.Model.StorageArea.StorageArea(
                existingId,
                "Location C",
                "Found Area",
                StorageAreaType.Warehouse,
                500
            );

            // Setup: O repositório retorna o objeto de domínio
            _mockStorageAreaRepo.Setup(repo => repo.GetById(existingId))
                .Returns(storageArea);

            // Act
            var result = await _service.GetStorageAreaByIdAsync(existingId);

            // Assert
            Assert.NotNull(result);
            Assert.Equal(existingId, result.Id);
            Assert.Equal("Found Area", result.Name);
        }

        // Teste para atualizar uma entidade que não existe
        [Fact]
        public async Task UpdateStorageAreaAsync_WhenStorageAreaNotFound_ShouldReturnNull()
        {
            // Arrange
            var updateDto = new NoIdStorageAreaDTO { Name = "New Name" };
            string nonExistentId = "STO9999999";

            // Setup: O repositório retorna null (não encontrado)
            _mockStorageAreaRepo.Setup(repo => repo.GetById(nonExistentId))
                .Returns((Domain.Model.StorageArea.StorageArea?)null);

            // Act
            var result = await _service.UpdateStorageAreaAsync(nonExistentId, updateDto);

            // Assert
            Assert.Null(result);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Never);
        }

        // Teste para apagar uma entidade que não existe
        [Fact]
        public async Task DeleteStorageAreaAsync_WhenNotFound_ShouldReturnFalse()
        {
            // Arrange
            string nonExistentId = "STO9999999";

            // Setup: O repositório retorna null (não encontrado)
            _mockStorageAreaRepo.Setup(repo => repo.GetById(nonExistentId))
                .Returns((Domain.Model.StorageArea.StorageArea?)null);

            // Act
            var result = await _service.DeleteStorageAreaAsync(nonExistentId);

            // Assert
            Assert.False(result);
            _mockStorageAreaRepo.Verify(repo => repo.Remove(It.IsAny<Domain.Model.StorageArea.StorageArea>()), Times.Never);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Never);
        }

        // Teste para apagar uma entidade com sucesso
        [Fact]
        public async Task DeleteStorageAreaAsync_WhenFound_ShouldReturnTrue()
        {
            // Arrange
            string existingId = "STO1234567";
            var storageArea = new Domain.Model.StorageArea.StorageArea(
                existingId,
                "Location D",
                "ToBeDeleted Area",
                StorageAreaType.Container,
                100
            );

            // Setup: O repositório encontra o objeto
            _mockStorageAreaRepo.Setup(repo => repo.GetById(existingId))
                .Returns(storageArea);

            // Act
            var result = await _service.DeleteStorageAreaAsync(existingId);

            // Assert
            Assert.True(result);
            _mockStorageAreaRepo.Verify(repo => repo.Remove(storageArea), Times.Once);
            _mockUnitOfWork.Verify(uow => uow.CompleteAsync(), Times.Once);
        }
    }
}*/