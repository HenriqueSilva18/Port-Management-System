using Application.DTO.ShippingAgent;
using Application.Services.ShippingAgent;
using Domain.IRepository.ShippingAgent;
using Domain.Model.Shared;
using Domain.Model.ShippingAgent;
using Moq;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Xunit;
using System;

namespace Application.Tests.ShippingAgent
{
    public class RepresentativeServiceTests
    {
        // Mocks para as dependências
        private readonly Mock<IOrganizationRepository> _mockOrgRepo;
        // O Sistema Sob Teste (SUT)
        private readonly RepresentativeService _service;

        // Dados de setup (Helpers)
        private Organization _testOrg;
        private Representative _testRep1;

        // Construtor que corre antes de cada teste
        public RepresentativeServiceTests()
        {
            _mockOrgRepo = new Mock<IOrganizationRepository>();
            
            // Instancia o serviço (SUT) com o repositório mockado
            _service = new RepresentativeService(_mockOrgRepo.Object);

            // Setup de dados base
            _testRep1 = new Representative("Admin Rep", "111111", "Portuguese", "admin@org.com", "+351911111111");
            var address = new Address("Main Street", "1", "1000-001", "Porto");
            
            // O serviço de Representative funciona através do agregado Organization
            _testOrg = new Organization(
                "ORG1234567", 
                "Test Org", 
                "TO", 
                "500111222", 
                address,
                new List<Representative> { _testRep1 }
            );

            // Setup padrão do mock: Quando o serviço pedir a org, devolve a nossa org de teste
            _mockOrgRepo.Setup(repo => repo.GetOrganizationByIdAsync(It.Is<Identifier>(id => id.Value == "ORG1234567")))
                .ReturnsAsync(_testOrg);
        }

        // Teste de criação (Happy Path)
        [Fact]
        public async Task CreateAsync_WithValidDTO_ShouldAddRepAndReturnDTO()
        {
            // Arrange
            var dto = new RepresentativeDTO
            {
                CitizenId = "222222",
                Name = "Novo Rep",
                Nationality = "Spanish",
                Email = "novo@rep.com",
                Phone = "+34912345678"
            };
            var errors = new List<string>();

            // Act
            var resultDto = await _service.CreateAsync("ORG1234567", dto, errors);

            // Assert
            Assert.NotNull(resultDto);
            Assert.Empty(errors);
            Assert.Equal("222222", resultDto.CitizenId);
            Assert.Equal("Novo Rep", resultDto.Name);

            // Verifica se o Repositório foi chamado para guardar (Update) a Org
            _mockOrgRepo.Verify(repo => repo.Update(It.IsAny<Organization>(), It.IsAny<List<string>>()), Times.Once);
            
            // Verifica se o Rep foi realmente adicionado ao agregado (na memória)
            Assert.Equal(2, _testOrg.Representatives.Count());
            Assert.True(_testOrg.Representatives.Any(r => r.CitizenId.Value == "222222"));
        }

        // Teste de criação (DTO inválido)
        [Fact]
        public async Task CreateAsync_WithInvalidDTO_ShouldReturnNullAndAddError()
        {
            // Arrange
            var dto = new RepresentativeDTO { Name = "Nome Com 1 Numero" }; // Nome inválido
            var errors = new List<string>();

            // Act
            // O ToDomain(dto) dentro do serviço vai falhar (lançar ArgumentException)
            var resultDto = await _service.CreateAsync("ORG1234567", dto, errors);

            // Assert
            Assert.Null(resultDto);
            Assert.NotEmpty(errors);
            Assert.Contains("Erro de validação do Representative", errors.First());
            
            // Verifica se o Update NUNCA foi chamado
            _mockOrgRepo.Verify(repo => repo.Update(It.IsAny<Organization>(), It.IsAny<List<string>>()), Times.Never);
        }

        // Teste de criação (Duplicado)
        [Fact]
        public async Task CreateAsync_WithDuplicateCitizenId_ShouldReturnNullAndAddError()
        {
            // Arrange
            // DTO com o mesmo CitizenId do _testRep1, MAS com dados válidos
            var dto = new RepresentativeDTO {
                CitizenId = "111111", // <-- Duplicate ID
                Name = "Nome Valido Duplicado",
                Nationality = "Spanish", // <-- Add missing valid data
                Email = "duplicado@valido.com", // <-- Add missing valid data
                Phone = "+34987654321" // <-- Add missing valid data
            };
            var errors = new List<string>();

            // Act
            // Agora, a validação do DTO->Domain deve passar,
            // e o org.AddRepresentative(repDomain) dentro do serviço vai retornar 'false'
            var resultDto = await _service.CreateAsync("ORG1234567", dto, errors);

            // Assert
            Assert.Null(resultDto);
            Assert.NotEmpty(errors);
            // Now assert the correct error message
            Assert.Contains("Não foi possível adicionar o Representative. Verifica duplicados", errors.First());

            _mockOrgRepo.Verify(repo => repo.Update(It.IsAny<Organization>(), It.IsAny<List<string>>()), Times.Never);
        }

        // Teste de atualização (Happy Path)
        [Fact]
        public async Task UpdateContactAsync_WithValidData_ShouldReturnTrue()
        {
            // Arrange
            var dto = new RepresentativeDTO 
            {
                CitizenId = "111111", // ID do _testRep1
                Email = "novo@email.com", 
                Phone = "+351933333333" 
            };
            var errors = new List<string>();

            // Act
            var result = await _service.UpdateContactAsync("ORG1234567", "111111", dto, errors);

            // Assert
            Assert.True(result);
            Assert.Empty(errors);
            // Verifica se o objeto de domínio foi atualizado
            Assert.Equal("novo@email.com", _testRep1.Email.Value);
            Assert.Equal("+351933333333", _testRep1.Phone.Value);
            
            // Verifica se o Update foi chamado
            _mockOrgRepo.Verify(repo => repo.Update(It.IsAny<Organization>(), It.IsAny<List<string>>()), Times.Once);
        }

        // Teste de desativação (Regra de Negócio: Não pode remover o último)
        [Fact]
        public async Task DeactivateAsync_WhenRemovingLastRep_ShouldReturnFalseAndAddError()
        {
            // Arrange
            string citizenIdToRemove = "111111"; // É o único Rep na _testOrg
            var errors = new List<string>();
            
            // (Verificação de setup: garantir que só há 1 rep)
            Assert.Equal(1, _testOrg.Representatives.Count());

            // Act
            // O org.RemoveRepresentative() vai retornar 'false'
            var result = await _service.DeactivateAsync("ORG1234567", citizenIdToRemove, errors);

            // Assert
            Assert.False(result);
            Assert.NotEmpty(errors);
            Assert.Contains("pode ser o último da organização", errors.First());
            
            // O Repositório NUNCA foi chamado para guardar
            _mockOrgRepo.Verify(repo => repo.Update(It.IsAny<Organization>(), It.IsAny<List<string>>()), Times.Never);
        }
    }
}