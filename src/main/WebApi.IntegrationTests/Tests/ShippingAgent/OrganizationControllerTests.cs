// WebApi.UnitTests.Controllers.ShippingAgent.OrganizationControllerTests.cs

using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Application.DTO.ShippingAgent;
using Application.Services.ShippingAgent;
using Domain.IRepository.ShippingAgent;
using Microsoft.AspNetCore.Mvc;
using Moq;
using WebApi.Controllers.ShippingAgent;
using Xunit;

namespace WebApi.UnitTests.Controllers.ShippingAgent
{
    // A classe deve ser ajustada para usar a injeção da interface
    public class OrganizationControllerTests
    {
        private static OrganizationDTO MakeDto(string id = "ORG1234567")
            => new OrganizationDTO { Id = id }; // só precisamos do Id nos asserts

        [Fact]
        public async Task GetAll_ShouldReturnOk_WithList()
        {
            // Arrange
            // MOCK DA CLASSE CONCRETA (OrganizationService)
            var service = new Mock<OrganizationService>(MockBehavior.Strict, Mock.Of<IOrganizationRepository>(), Mock.Of<IRepresentativeRepository>());
            var expected = new List<OrganizationDTO> { MakeDto("ORG1234567"), MakeDto("ORG1234568") };

            service.Setup(s => s.GetAllAsync()).ReturnsAsync(expected);

            var controller = new OrganizationController(service.Object); // Aceita OrganizationService

            // Act
            var result = await controller.GetOrganizations(); // Renomeado para o método correto GetOrganizations

            // Assert
            var ok = Assert.IsType<OkObjectResult>(result.Result);
            var value = Assert.IsAssignableFrom<IEnumerable<OrganizationDTO>>(ok.Value);
            Assert.Equal(2, value.Count());

            service.Verify(s => s.GetAllAsync(), Times.Once);
        }

        [Fact]
        public async Task GetById_WhenFound_ShouldReturnOk_WithItem()
        {
            // Arrange
            var service = new Mock<OrganizationService>(MockBehavior.Strict, Mock.Of<IOrganizationRepository>(), Mock.Of<IRepresentativeRepository>());
            var expected = MakeDto("ORG1234567");

            service.Setup(s => s.GetByIdAsync("ORG1234567")).ReturnsAsync(expected);

            var controller = new OrganizationController(service.Object);

            // Act
            var result = await controller.GetOrganizationById("ORG1234567"); // Renomeado para o método correto

            // Assert
            var ok = Assert.IsType<OkObjectResult>(result.Result);
            var value = Assert.IsAssignableFrom<OrganizationDTO>(ok.Value);
            Assert.Equal("ORG1234567", value.Id);

            service.Verify(s => s.GetByIdAsync("ORG1234567"), Times.Once);
        }

        [Fact]
        public async Task GetById_WhenNotFound_ShouldReturnNotFound()
        {
            // Arrange
            var service = new Mock<OrganizationService>(MockBehavior.Strict, Mock.Of<IOrganizationRepository>(), Mock.Of<IRepresentativeRepository>());

            // Retorna null quando não encontra
            service.Setup(s => s.GetByIdAsync("ORG1234567")).ReturnsAsync((OrganizationDTO)null!);

            var controller = new OrganizationController(service.Object);

            // Act
            var result = await controller.GetOrganizationById("ORG1234567");

            // Assert
            // CORRIGIDO: O Controller.cs retorna NotFound(mensagem), que é NotFoundObjectResult
            Assert.IsType<NotFoundObjectResult>(result.Result); 

            service.Verify(s => s.GetByIdAsync("ORG1234567"), Times.Once);
        }

        [Fact]
        public async Task Put_WhenNotFound_ShouldReturnNotFound_WithErrors()
        {
            // Arrange
            var orgId = "ORG1234567";
            var service = new Mock<OrganizationService>(MockBehavior.Strict, Mock.Of<IOrganizationRepository>(), Mock.Of<IRepresentativeRepository>());
            var input = MakeDto(orgId);

            // Simula falha no Update
            service
                .Setup(s => s.Update(orgId, input, It.IsAny<List<string>>()))
                .Callback((string _, OrganizationDTO __, List<string> errors) => errors.Add($"Organização com ID '{orgId}' não encontrada.")) // Mensagem exata do serviço
                .ReturnsAsync(false);

            // CORRIGIDO: Adicionar Setup para a chamada GetByIdAsync feita pelo controlador na versão anterior
            // Neste cenário (Not Found), GetByIdAsync deve retornar null.
            service.Setup(s => s.GetByIdAsync(orgId)).ReturnsAsync((OrganizationDTO)null!);

            var controller = new OrganizationController(service.Object);

            // Act
            var result = await controller.PutOrganization(orgId, input);

            // Assert
            var nf = Assert.IsType<NotFoundObjectResult>(result);
            var errors = Assert.IsAssignableFrom<IEnumerable<string>>(nf.Value);
            Assert.Contains(errors, e => e.Contains("não encontrada")); // Verifica a mensagem de erro

            service.Verify(s => s.Update(orgId, input, It.IsAny<List<string>>()), Times.Once);
            // CORRIGIDO: Verificar a chamada extra (opcional, mas bom para garantir)
            service.Verify(s => s.GetByIdAsync(orgId), Times.Once);
        }

        [Fact]
        public async Task Put_WhenValidationError_ShouldReturnBadRequest_WithErrors()
        {
            // Arrange
             var orgId = "ORG1234567";
            var service = new Mock<OrganizationService>(MockBehavior.Strict, Mock.Of<IOrganizationRepository>(), Mock.Of<IRepresentativeRepository>());
            var input = MakeDto(orgId);
            var existingDto = MakeDto(orgId); // DTO que simula a organização existente

            // Simula falha no Update devido a validação
            service
                .Setup(s => s.Update(orgId, input, It.IsAny<List<string>>()))
                .Callback((string _, OrganizationDTO __, List<string> errors) => errors.Add("Erro de validação ao atualizar dados da Organização: dados inválidos"))
                .ReturnsAsync(false);

             // CORRIGIDO: Adicionar Setup para a chamada GetByIdAsync feita pelo controlador na versão anterior
            // Neste cenário (Validation Error), a organização existe, então GetByIdAsync deve retornar um DTO.
            service.Setup(s => s.GetByIdAsync(orgId)).ReturnsAsync(existingDto);

            var controller = new OrganizationController(service.Object);

            // Act
            var result = await controller.PutOrganization(orgId, input);

            // Assert
            var bad = Assert.IsType<BadRequestObjectResult>(result);
            var errors = Assert.IsAssignableFrom<IEnumerable<string>>(bad.Value);
            Assert.Contains(errors, e => e.ToLower().Contains("validação"));

            service.Verify(s => s.Update(orgId, input, It.IsAny<List<string>>()), Times.Once);
             // CORRIGIDO: Verificar a chamada extra (opcional)
            service.Verify(s => s.GetByIdAsync(orgId), Times.Once);
        }

        [Fact]
        public async Task Post_WhenSuccess_ShouldReturnCreatedAtAction()
        {
            // Arrange
            var service = new Mock<OrganizationService>(MockBehavior.Strict, Mock.Of<IOrganizationRepository>(), Mock.Of<IRepresentativeRepository>());
            var inputDto = MakeDto("ORG1234567");
            var createdDto = MakeDto("ORG1234567");

            // Simula a criação bem-sucedida, retornando o objeto DTO
            service
                .Setup(s => s.Add(inputDto, It.IsAny<List<string>>()))
                .ReturnsAsync(createdDto);

            var controller = new OrganizationController(service.Object);

            // Act
            var result = await controller.PostOrganization(inputDto); // Renomeado para o método correto PostOrganization

            // Assert
            // CORRIGIDO: Aceder à propriedade .Result do ActionResult<T>
            var created = Assert.IsType<CreatedAtActionResult>(result.Result);
            var value = Assert.IsAssignableFrom<OrganizationDTO>(created.Value);
            Assert.Equal("ORG1234567", value.Id); // Verifica se o ID do objeto retornado é o esperado

            service.Verify(s => s.Add(inputDto, It.IsAny<List<string>>()), Times.Once);
        }

        [Fact]
        public async Task Post_WhenValidationError_ShouldReturnBadRequest_WithErrors()
        {
            // Arrange
            var service = new Mock<OrganizationService>(MockBehavior.Strict, Mock.Of<IOrganizationRepository>(), Mock.Of<IRepresentativeRepository>());
            var inputDto = MakeDto("ORG1234567");

            // Simula a falha na validação, retornando null e adicionando erro à lista
            service
                .Setup(s => s.Add(inputDto, It.IsAny<List<string>>()))
                .Callback((OrganizationDTO _, List<string> errors) => errors.Add("A Organização deve ter pelo menos um representante no registo inicial."))
                .ReturnsAsync((OrganizationDTO)null!);

            var controller = new OrganizationController(service.Object);

            // Act
            var result = await controller.PostOrganization(inputDto);

            // Assert
            // CORRIGIDO: Aceder à propriedade .Result do ActionResult<T>
            var bad = Assert.IsType<BadRequestObjectResult>(result.Result);
            var errors = Assert.IsAssignableFrom<IEnumerable<string>>(bad.Value);
            Assert.Contains(errors, e => e.ToLower().Contains("representante"));

            service.Verify(s => s.Add(inputDto, It.IsAny<List<string>>()), Times.Once);
        }
    }
}