using Application.DTO.StorageArea;
using Application.Services.StorageArea; // IStorageAreaService
using Microsoft.AspNetCore.Mvc;
using Moq;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using WebApi.Controllers.StorageArea; // StorageAreaController
using Xunit;

namespace Application.Tests.StorageArea
{
    public class StorageAreaControllerTests
    {
        // Mock para o Application Service
        private readonly Mock<IStorageAreaService> _mockService;
        // O System Under Test (SUT)
        private readonly StorageAreaController _controller;

        // Construtor: Executado antes de cada teste para configurar os mocks
        public StorageAreaControllerTests()
        {
            _mockService = new Mock<IStorageAreaService>(); 
            
            // Instancia o Controller (SUT) com o serviço mockado
            _controller = new StorageAreaController(_mockService.Object);
        }

        // --- 1. POST (Create) ---
        
        [Fact]
        public async Task CreateStorageArea_WithValidDTO_ShouldReturnCreated()
        {
            // Arrange
            var inputDto = new NoIdStorageAreaDTO { Name = "Area Teste", Type = "Yard", MaximumCapacityTEUs = 100 };
            var returnedDto = new StorageAreaDTO { Id = "STO0000001", Name = "Area Teste" };
            
            // Setup: Simula o serviço a retornar um DTO com o ID gerado (Sucesso)
            _mockService.Setup(s => s.CreateStorageAreaAsync(It.IsAny<NoIdStorageAreaDTO>()))
                .ReturnsAsync(returnedDto);

            // Act
            var actionResult = await _controller.CreateStorageArea(inputDto);

            // Assert
            // Verifica se a resposta HTTP é 201 Created (usando Created, não CreatedAtAction no teu controller)
            var result = Assert.IsType<CreatedResult>(actionResult);
            // Verifica o valor retornado
            var storageArea = Assert.IsType<StorageAreaDTO>(result.Value);
            Assert.Equal(returnedDto.Id, storageArea.Id);
            Assert.Equal((int)System.Net.HttpStatusCode.Created, result.StatusCode);
        }

        [Fact]
        public async Task CreateStorageArea_WhenServiceFails_ShouldReturnBadRequest()
        {
            // Arrange
            var inputDto = new NoIdStorageAreaDTO { Name = "Invalid Capacity", MaximumCapacityTEUs = 0 };
            
            // Setup 1: Simula o serviço a retornar null (Falha por duplicação, por exemplo)
            _mockService.Setup(s => s.CreateStorageAreaAsync(It.IsAny<NoIdStorageAreaDTO>()))
                .ReturnsAsync((StorageAreaDTO)null);

            // Setup 2 (mais comum para BadRequest): Simula o serviço a lançar uma ArgumentException (Falha de validação de domínio)
            _mockService.Setup(s => s.CreateStorageAreaAsync(It.IsAny<NoIdStorageAreaDTO>()))
                .ThrowsAsync(new ArgumentException("Capacidade inválida."));

            // Act
            var actionResult = await _controller.CreateStorageArea(inputDto);

            // Assert
            // Verifica se a resposta HTTP é 400 BadRequest
            var result = Assert.IsType<BadRequestObjectResult>(actionResult);
            // Verifica a mensagem de erro
            Assert.Contains("Capacidade inválida.", result.Value.ToString());
        }

        // --- 2. GET (Read) ---
        
        [Fact]
        public async Task GetStorageAreaById_WhenFound_ShouldReturnOk()
        {
            // Arrange
            string testId = "STO0000005";
            var returnedDto = new StorageAreaDTO { Id = testId, Name = "Found Area" };
            
            // Setup: Simula o serviço a encontrar a Área de Armazenamento
            _mockService.Setup(s => s.GetStorageAreaByIdAsync(testId))
                .ReturnsAsync(returnedDto);

            // Act
            var actionResult = await _controller.GetStorageAreaById(testId);

            // Assert
            // Verifica se a resposta HTTP é 200 Ok
            var result = Assert.IsType<OkObjectResult>(actionResult);
            // Verifica se o objeto retornado é o DTO esperado
            var storageArea = Assert.IsType<StorageAreaDTO>(result.Value);
            Assert.Equal(testId, storageArea.Id);
        }

        [Fact]
        public async Task GetStorageAreaById_WhenNotFound_ShouldReturnNotFound()
        {
            // Arrange
            string nonExistentId = "STO9999999";
            
            // Setup: Simula o serviço a retornar null (Não encontrado)
            _mockService.Setup(s => s.GetStorageAreaByIdAsync(nonExistentId))
                .ReturnsAsync((StorageAreaDTO)null);

            // Act
            var actionResult = await _controller.GetStorageAreaById(nonExistentId);

            // Assert
            // Verifica se a resposta HTTP é 404 NotFound
            Assert.IsType<NotFoundObjectResult>(actionResult);
        }

        // --- 3. PUT (Update) ---

        [Fact]
        public async Task UpdateStorageArea_WithValidDTO_ShouldReturnOk()
        {
            // Arrange
            string testId = "STO0000002";
            var inputDto = new NoIdStorageAreaDTO { Name = "New Name", MaximumCapacityTEUs = 200 };
            var updatedDto = new StorageAreaDTO { Id = testId, Name = "New Name", MaximumCapacityTEUs = 200 };

            // Setup: Simula o serviço a atualizar e retornar o DTO
            _mockService.Setup(s => s.UpdateStorageAreaAsync(testId, It.IsAny<NoIdStorageAreaDTO>()))
                .ReturnsAsync(updatedDto);

            // Act
            var actionResult = await _controller.UpdateStorageArea(testId, inputDto);

            // Assert
            var result = Assert.IsType<OkObjectResult>(actionResult);
            var storageArea = Assert.IsType<StorageAreaDTO>(result.Value);
            Assert.Equal("New Name", storageArea.Name);
            Assert.Equal(200, storageArea.MaximumCapacityTEUs);
        }

        [Fact]
        public async Task UpdateStorageArea_WhenNotFound_ShouldReturnNotFound()
        {
            // Arrange
            string nonExistentId = "STO0000000";
            var inputDto = new NoIdStorageAreaDTO { Name = "Updater" };
            
            // Setup: Simula o serviço a retornar null (Não encontrado)
            _mockService.Setup(s => s.UpdateStorageAreaAsync(nonExistentId, It.IsAny<NoIdStorageAreaDTO>()))
                .ReturnsAsync((StorageAreaDTO)null);

            // Act
            var actionResult = await _controller.UpdateStorageArea(nonExistentId, inputDto);

            // Assert
            Assert.IsType<NotFoundObjectResult>(actionResult);
        }

        // --- 4. DELETE (Delete) ---

        [Fact]
        public async Task DeleteStorageArea_WhenSuccessful_ShouldReturnNoContent()
        {
            // Arrange
            string testId = "STO0000003";
            
            // Setup: Simula o serviço a retornar true (Sucesso)
            _mockService.Setup(s => s.DeleteStorageAreaAsync(testId))
                .ReturnsAsync(true);

            // Act
            var actionResult = await _controller.DeleteStorageArea(testId);

            // Assert
            // Verifica se a resposta HTTP é 204 NoContent
            Assert.IsType<NoContentResult>(actionResult);
        }
        
        [Fact]
        public async Task DeleteStorageArea_WhenNotFound_ShouldReturnNotFound()
        {
            // Arrange
            string nonExistentId = "STO9999998";
            
            // Setup: Simula o serviço a retornar false (ID não existe)
            _mockService.Setup(s => s.DeleteStorageAreaAsync(nonExistentId))
                .ReturnsAsync(false);

            // Act
            var actionResult = await _controller.DeleteStorageArea(nonExistentId);

            // Assert
            Assert.IsType<NotFoundObjectResult>(actionResult);
        }
    }
}