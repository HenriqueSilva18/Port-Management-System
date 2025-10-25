// Ficheiro: OrganizationApiIntegrationTests.cs

using System.Net;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Xunit;
using Application.DTO.ShippingAgent; // Para deserializar o resultado

namespace WebApi.IntegrationTests.Tests
{
    // Usa a mesma Collection Sequential para garantir estado da DB em memória
    [Collection("Sequential")]
    // Assumimos que tem uma classe base IntegrationTestsWebApplicationFactory<Program>
    public class OrganizationApiIntegrationTests : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly HttpClient _client;

        public OrganizationApiIntegrationTests(IntegrationTestsWebApplicationFactory<Program> factory)
            => _client = factory.CreateClient();

        // Helper para criar conteúdo JSON
        private static StringContent Json(object o) =>
            new StringContent(JsonSerializer.Serialize(o), Encoding.UTF8, "application/json");

        // --- Teste E2E Completo: POST -> GET -> PUT ---

        [Fact]
        public async Task Post_Get_Put_Organization_E2E_Flow()
        {
            var orgId = "ORG1234567";

            // #1. POST (Create)
            var createBody = new
            {
                Id = orgId,
                TaxNumber = "PT-500000001",
                LegalName = "ACME Shipping",
                AlternativeName = "ACME",
                Street = "Av. Porto 100", City = "Porto", PostalCode = "4000-000", Country = "PT",
                Representatives = new[]
                {
                    new { CitizenId = "CIT100", Name = "Alice", Nationality = "PT", Email = "a@acme.com", Phone = "+351910000001" }
                }
            };
            var postRes = await _client.PostAsync("/api/Organization", Json(createBody));
            Assert.Equal(HttpStatusCode.Created, postRes.StatusCode); // Verifica 201 Created

            // #2. GET (Read)
            var getRes = await _client.GetAsync($"/api/Organization/{orgId}");
            Assert.Equal(HttpStatusCode.OK, getRes.StatusCode);
            var orgJson = await getRes.Content.ReadAsStringAsync();
            var orgDTO = JsonSerializer.Deserialize<OrganizationDTO>(orgJson, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
            Assert.NotNull(orgDTO);
            Assert.Equal(orgId, orgDTO.Id);
            Assert.Single(orgDTO.Representatives);

            // #3. PUT (Update)
            var updateBody = new
            {
                Id = orgId,
                TaxNumber = orgDTO.TaxNumber,
                LegalName = "ACME Updated LTD", // NOVO
                AlternativeName = orgDTO.AlternativeName,
                Street = "New Street 123", City = "New City Name", PostalCode = "9999-999", Country = "ES", // NOVO Endereço
                Representatives = new[]
                {
                    new { CitizenId = "CIT100", Name = "Alice", Nationality = "PT", Email = "a@acme.com", Phone = "+351910000001" },
                    new { CitizenId = "CIT101", Name = "Bob", Nationality = "PT", Email = "b@acme.com", Phone = "+351910000002" }
                }
            };
            var putRes = await _client.PutAsync($"/api/Organization/{orgId}", Json(updateBody));
            Assert.Equal(HttpStatusCode.OK, putRes.StatusCode); // Verifica 200 OK

            // #4. GET (Verify Update)
            var getUpdatedRes = await _client.GetAsync($"/api/Organization/{orgId}");
            Assert.Equal(HttpStatusCode.OK, getUpdatedRes.StatusCode);
            var updatedOrgJson = await getUpdatedRes.Content.ReadAsStringAsync();
            var updatedOrgDTO = JsonSerializer.Deserialize<OrganizationDTO>(updatedOrgJson, new JsonSerializerOptions { PropertyNameCaseInsensitive = true });
            Assert.Equal("ACME Updated LTD", updatedOrgDTO.LegalName);
            Assert.Equal(2, updatedOrgDTO.Representatives.Count);
            Assert.Equal("New Street 123", updatedOrgDTO.Street);
        }

        // --- Testes de Falha (POST) ---

        [Fact]
        public async Task Post_BadId_ShouldReturnBadRequest()
        {
            var body = new { Id = "BAD1", /* ... outros campos ... */ Representatives = new[] { new { CitizenId = "CITX", Name = "X", Nationality = "PT", Email = "x@acme.com", Phone = "+351910000003" } } };
            var res = await _client.PostAsync("/api/Organization", Json(body));
            Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
        }

        [Fact]
        public async Task Post_WithoutRepresentatives_ShouldReturnBadRequest()
        {
            var body = new { Id = "ORGNOREP", /* ... outros campos ... */ Representatives = new object[] { } };
            var res = await _client.PostAsync("/api/Organization", Json(body));
            Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
        }

        // --- Testes de Falha (GET e PUT) ---

        [Fact]
        public async Task Get_NonExistentOrganization_ShouldReturnNotFound()
        {
            var response = await _client.GetAsync("/api/Organization/ORG404NOTFOUND"); // ID inválido -> 404
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        }


        /*[Fact]
        public async Task Put_NonExistentOrganization_ShouldReturnNotFound()
        {
            var orgId = "ORG9999999"; // Formato válido, mas não existe

            // CORRIGIDO: Usar dados mais realistas para evitar falha de validação de VOs
            var updateBody = new
            {
                Id = orgId,
                LegalName = "Update Test Non Existent",
                TaxNumber = "PT-999999999", // Assumindo formato válido
                Street = "Rua Inexistente 123", // String mais longa
                City = "Cidade Fantasma",   // String mais longa
                PostalCode = "1000-000",
                Country = "PT",
                Representatives = new[] { new { CitizenId = "CITPUT9", Name = "Rep Fantasma", Nationality = "PT", Email = "r9@a.com", Phone = "+351999999999" } }
            };

            // Act
            var putRes = await _client.PutAsync($"/api/Organization/{orgId}", Json(updateBody));

            // Assert
            Assert.Equal(HttpStatusCode.NotFound, putRes.StatusCode);
        }*/

        [Fact]
        public async Task Put_IdMismatch_ShouldReturnBadRequest()
        {
            // Arrange
            var routeId = "ORG1234567";
            var bodyId = "ORG_ID_MISMATCH"; // ID diferente
            var body = new { Id = bodyId, /* ... outros campos ... */ Representatives = new[] { new { CitizenId = "CITPUT", Name = "R", Nationality = "PT", Email = "r@a.com", Phone = "+3519" } } };

            // Act
            var putRes = await _client.PutAsync($"/api/Organization/{routeId}", Json(body));

            // Assert
            Assert.Equal(HttpStatusCode.BadRequest, putRes.StatusCode);
        }
    }
}