using Application.DTO.ShippingAgent;
using Application.Services.ShippingAgent;
using Domain.IRepository.ShippingAgent;
using Domain.Model.ShippingAgent;
using Domain.Model.Shared;
using Moq;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Xunit;
using System;

namespace Application.Tests.ShippingAgent
{
    public class OrganizationServiceTests
    {
        private readonly Mock<IOrganizationRepository> _mockOrgRepo;
        private readonly Mock<IRepresentativeRepository> _mockRepRepo;
        private readonly OrganizationService _service;

        // --- Helpers ---
        // CORRIGIDO: DTO completo com todos os campos de RepresentativeDTO
        private static OrganizationDTO MakeDTO(string id) => new OrganizationDTO {
            Id = id,
            LegalName = "Name " + id,
            AlternativeName = "Alt " + id,
            TaxNumber = "999999990",
            Street = "Rua", City = "Porto", PostalCode = "4000-000", Country = "PT",
            Representatives = new List<RepresentativeDTO> { 
                new RepresentativeDTO { 
                    CitizenId = "CIT001", 
                    Name = "Rep A",
                    // Adicionados os campos que faltam para que RepresentativeDTO.ToDomain() funcione
                    Nationality = "PT", 
                    Email = "a@a.pt",
                    Phone = "+3519"
                } 
            }
        };

        private static Organization MakeDomain(string id) => new Organization(
            id, "Name " + id, "Alt " + id, "999999990", new Address("Rua", "Porto", "4000-000", "PT"),
            new List<Representative> { new Representative("Rep A", "CIT001", "PT", "a@a.pt", "+3519") }
        );

        public OrganizationServiceTests()
        {
            _mockOrgRepo = new Mock<IOrganizationRepository>(MockBehavior.Strict);
            _mockRepRepo = new Mock<IRepresentativeRepository>(); // Removido MockBehavior.Strict para RepRepo
            _service = new OrganizationService(_mockOrgRepo.Object, _mockRepRepo.Object);
        }

        // --- Testes Get All ---

        [Fact]
        public async Task GetAllAsync_ShouldReturnListOfOrganizations()
        {
            // Arrange
            var domainList = new List<Organization> { MakeDomain("ORG1234567"), MakeDomain("ORG1234568") };

            _mockOrgRepo.Setup(r => r.GetOrganizationsAsync()).ReturnsAsync(domainList);

            // Act
            var result = await _service.GetAllAsync();

            // Assert
            Assert.Equal(2, result.Count());
            _mockOrgRepo.Verify(r => r.GetOrganizationsAsync(), Times.Once);
        }

        // --- Testes Get By Id ---

        [Fact]
        public async Task GetByIdAsync_WhenFound_ShouldReturnDTO()
        {
            // Arrange
            var domain = MakeDomain("ORG1234567");

            _mockOrgRepo.Setup(r => r.GetOrganizationByIdAsync(It.Is<Identifier>(i => i.Value == "ORG1234567"))).ReturnsAsync(domain);

            // Act
            var result = await _service.GetByIdAsync("ORG1234567");

            // Assert
            Assert.NotNull(result);
            Assert.Equal("ORG1234567", result.Id);
            _mockOrgRepo.Verify(r => r.GetOrganizationByIdAsync(It.Is<Identifier>(i => i.Value == "ORG1234567")), Times.Once);
        }

        [Fact]
        public async Task GetByIdAsync_WhenNotFound_ShouldReturnNull()
        {
            // Arrange
            _mockOrgRepo.Setup(r => r.GetOrganizationByIdAsync(It.IsAny<Identifier>())).ReturnsAsync((Organization)null!);

            // Act
            var result = await _service.GetByIdAsync("ORG1234567");

            // Assert
            Assert.Null(result);
            _mockOrgRepo.Verify(r => r.GetOrganizationByIdAsync(It.Is<Identifier>(i => i.Value == "ORG1234567")), Times.Once);
        }

        // --- Testes Add (Usando OrganizationDTO) ---

        [Fact]
        public async Task Add_WithValidDTO_ShouldReturnCreatedDTO()
        {
            // Arrange
            var dto = MakeDTO("ORG1234567");
            var domain = MakeDomain("ORG1234567");
            var errors = new List<string>();

            _mockOrgRepo.Setup(r => r.OrganizationExists(It.IsAny<Identifier>())).ReturnsAsync(false);
            _mockOrgRepo.Setup(r => r.Add(It.IsAny<Organization>())).ReturnsAsync(domain);

            // CORRIGIDO: Mudar de GetRepresentativeByIdAsync para RepresentativeExists
            _mockRepRepo
                .Setup(r => r.RepresentativeExists(It.IsAny<CitizenId>())) // O serviço chama RepresentativeExists
                .ReturnsAsync(false); // Simula que o representante não existe

            // Act
            var result = await _service.Add(dto, errors);

            // Assert
            Assert.NotNull(result); // Agora não deve ser nulo
            Assert.Empty(errors);
            _mockOrgRepo.Verify(r => r.Add(It.IsAny<Organization>()), Times.Once);
        }

        [Fact]
        public async Task Add_WithExistingOrganizationId_ShouldReturnNullAndAddError()
        {
            // Arrange
            var dto = MakeDTO("ORG1234567");
            var errors = new List<string>();

            _mockOrgRepo.Setup(r => r.OrganizationExists(It.IsAny<Identifier>())).ReturnsAsync(true);

            // Act
            var result = await _service.Add(dto, errors);

            // Assert
            Assert.Null(result);
            Assert.Contains("Organização com ID 'ORG1234567' já existe.", errors);
            _mockOrgRepo.Verify(r => r.Add(It.IsAny<Organization>()), Times.Never);
        }

        // --- Testes Update ---

        [Fact]
        public async Task Update_WithValidDTO_ShouldReturnTrue()
        {
            // Arrange
            const string id = "ORG1234567";
            var dto = MakeDTO(id);
            var domain = MakeDomain(id);
            var errors = new List<string>();

            _mockOrgRepo.Setup(r => r.GetOrganizationByIdAsync(It.Is<Identifier>(i => i.Value == id))).ReturnsAsync(domain);
            _mockOrgRepo.Setup(r => r.Update(It.IsAny<Organization>(), errors)).ReturnsAsync(domain);

            // Setup para o SynchronizeRepresentatives
            _mockRepRepo
                .Setup(r => r.GetRepresentativeByIdAsync(It.IsAny<CitizenId>()))
                .ReturnsAsync((Representative?)null!);

            // Act
            var result = await _service.Update(id, dto, errors);

            // Assert
            Assert.True(result);
            Assert.Empty(errors);
            _mockOrgRepo.Verify(r => r.Update(domain, errors), Times.Once);
        }

        [Fact]
        public async Task Update_WhenOrganizationNotFound_ShouldReturnFalseAndAddError()
        {
            // Arrange
            const string id = "ORG1234567";
            var dto = MakeDTO(id);
            var errors = new List<string>();

            _mockOrgRepo.Setup(r => r.GetOrganizationByIdAsync(It.Is<Identifier>(i => i.Value == id))).ReturnsAsync((Organization)null!);

            // Act
            var result = await _service.Update(id, dto, errors);

            // Assert
            Assert.False(result);
            Assert.Contains("Organização com ID 'ORG1234567' não encontrada.", errors);
            _mockOrgRepo.Verify(r => r.Update(It.IsAny<Organization>(), errors), Times.Never);
        }

        [Fact]
        public async Task Update_WhenDomainValidationFails_ShouldReturnFalseAndAddError()
        {
            // Arrange
            const string id = "ORG1234567";
            var dto = MakeDTO(id);
            dto.LegalName = ""; // Inválido (baseado no OrganizationDomainTests)

            var domain = MakeDomain(id);
            var errors = new List<string>();

            _mockOrgRepo.Setup(r => r.GetOrganizationByIdAsync(It.Is<Identifier>(i => i.Value == id))).ReturnsAsync(domain);
            // NOTA: O _mockOrgRepo.Update NÃO é configurado, porque a lógica de serviço
            // corrigida (que verifica o bool de domain.UpdateNames) deve
            // retornar 'false' ANTES de chamar _mockOrgRepo.Update.

            // Act
            var result = await _service.Update(id, dto, errors);

            // Assert
            Assert.False(result);
            // A mensagem de erro específica depende da correção no OrganizatonService.cs
            Assert.Contains(errors, e => e.ToLower().Contains("validação") || e.ToLower().Contains("nomes inválidos"));
            _mockOrgRepo.Verify(r => r.Update(It.IsAny<Organization>(), errors), Times.Never);
        }
    }
}