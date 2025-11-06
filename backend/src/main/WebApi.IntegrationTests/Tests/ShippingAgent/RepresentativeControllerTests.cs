using Application.DTO.ShippingAgent;
using Application.Services.ShippingAgent;
using Microsoft.AspNetCore.Mvc;
using Moq;
using System.Collections.Generic;
using System.Threading.Tasks;
using WebApi.Controllers.ShippingAgent;
using Xunit;
using System;

namespace WebApi.Tests.ShippingAgent
{
    public class RepresentativeControllerTests
    {
        // Mock para o Serviço de Aplicação
        private readonly Mock<IRepresentativeService> _mockService;
        // O Sistema Sob Teste (SUT)
        private readonly RepresentativeController _controller;

        private readonly string _testOrgId = "ORG1234567";
        private readonly string _testRepId = "123456";
        private readonly RepresentativeDTO _testDto;

        // Construtor que corre antes de cada teste
        public RepresentativeControllerTests()
        {
            _mockService = new Mock<IRepresentativeService>();
            // Instancia o controller (SUT) com o serviço mockado
            _controller = new RepresentativeController(_mockService.Object);

            _testDto = new RepresentativeDTO
            {
                CitizenId = _testRepId,
                Name = "Test Rep",
                Email = "test@rep.com",
                Phone = "+351912345678",
                Nationality = "Test"
            };
        }

        // Teste de criação (POST - Happy Path)
        [Fact]
        public async Task Create_WithValidDTO_ShouldReturnCreatedAtAction()
        {
            // Arrange
            // Setup do mock do serviço para retornar o DTO (simulando sucesso)
            _mockService.Setup(s => s.CreateAsync(_testOrgId, _testDto, It.IsAny<List<string>>()))
                .ReturnsAsync(_testDto);

            // Act
            var actionResult = await _controller.Create(_testOrgId, _testDto);

            // Assert
            // Verifica se a resposta HTTP é 201 CreatedAtAction
            var result = Assert.IsType<CreatedAtActionResult>(actionResult.Result);
            // Verifica se aponta para a ação 'GetById'
            Assert.Equal(nameof(_controller.GetById), result.ActionName);
            // Verifica se o objeto retornado é o DTO
            Assert.Equal(_testRepId, ((RepresentativeDTO)result.Value).CitizenId);
        }

        // Teste de criação (POST - Falha do Serviço)
        [Fact]
        public async Task Create_WhenServiceReturnsErrors_ShouldReturnBadRequest()
        {
            // Arrange
            // Setup do mock para simular uma falha (ex: duplicado)
            _mockService.Setup(s => s.CreateAsync(_testOrgId, _testDto, It.IsAny<List<string>>()))
                .Callback((string orgId, RepresentativeDTO dto, List<string> errors) => errors.Add("Erro simulado"))
                .ReturnsAsync((RepresentativeDTO)null); // Retorna null em caso de falha

            // Act
            var actionResult = await _controller.Create(_testOrgId, _testDto);

            // Assert
            // Verifica se a resposta HTTP é 400 BadRequest
            var result = Assert.IsType<BadRequestObjectResult>(actionResult.Result);
            Assert.Contains("Erro simulado", (List<string>)result.Value);
        }

        // Teste de criação (POST - Organização Não Encontrada)
        [Fact]
        public async Task Create_WhenOrgNotFound_ShouldReturnNotFound()
        {
            // Arrange
            // Setup do mock para simular uma 'KeyNotFoundException' (lançada pelo serviço)
            _mockService.Setup(s => s.CreateAsync(_testOrgId, _testDto, It.IsAny<List<string>>()))
                .ThrowsAsync(new KeyNotFoundException($"Org '{_testOrgId}' não encontrada."));

            // Act
            var actionResult = await _controller.Create(_testOrgId, _testDto);

            // Assert
            // Verifica se a resposta HTTP é 404 NotFound
            var result = Assert.IsType<NotFoundObjectResult>(actionResult.Result);
            Assert.Contains($"Org '{_testOrgId}' não encontrada.", (string[])result.Value);
        }

        // Teste de obtenção (GET - Não Encontrado)
        [Fact]
        public async Task GetById_WhenNotFound_ShouldReturnNotFound()
        {
            // Arrange
            string nonExistentId = "999999";
            // Setup do mock para retornar 'null' (simulando não encontrado)
            _mockService.Setup(s => s.GetByIdAsync(_testOrgId, nonExistentId))
                .ReturnsAsync((RepresentativeDTO)null);

            // Act
            var actionResult = await _controller.GetById(_testOrgId, nonExistentId);

            // Assert
            // Verifica se a resposta HTTP é 404 NotFound
            Assert.IsType<NotFoundResult>(actionResult.Result);
        }

        // Teste de atualização (PUT - Happy Path)
        [Fact]
        public async Task Update_WithValidData_ShouldReturnNoContent()
        {
            // Arrange
            // Setup do mock para retornar 'true' (simulando sucesso)
            _mockService.Setup(s => s.UpdateContactAsync(_testOrgId, _testRepId, _testDto, It.IsAny<List<string>>()))
                .ReturnsAsync(true);

            // Act
            var actionResult = await _controller.Update(_testOrgId, _testRepId, _testDto);

            // Assert
            // Verifica se a resposta HTTP é 204 NoContent
            Assert.IsType<NoContentResult>(actionResult);
        }
        
        // Teste de desativação (DELETE - Falha)
        [Fact]
        public async Task Deactivate_WhenServiceReturnsErrors_ShouldReturnBadRequest()
        {
            // Arrange
            // Setup do mock para retornar 'false' (ex: não pode apagar o último rep)
            _mockService.Setup(s => s.DeactivateAsync(_testOrgId, _testRepId, It.IsAny<List<string>>()))
                 .Callback((string orgId, string repId, List<string> errors) => errors.Add("Não pode ser o último"))
                .ReturnsAsync(false);

            // Act
            var actionResult = await _controller.Deactivate(_testOrgId, _testRepId);

            // Assert
            // Verifica se a resposta HTTP é 400 BadRequest
            var result = Assert.IsType<BadRequestObjectResult>(actionResult);
            Assert.Contains("Não pode ser o último", (List<string>)result.Value);
        }
    }
}