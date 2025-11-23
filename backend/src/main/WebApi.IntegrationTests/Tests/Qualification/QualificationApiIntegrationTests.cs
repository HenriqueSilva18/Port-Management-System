/*using Application.DTO.Qualification;
using DataModel.Repository;
using Microsoft.Extensions.DependencyInjection;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Threading.Tasks;
using WebApi;
using Xunit;

namespace WebApi.IntegrationTests.Tests.Qualification
{
    public class QualificationApiIntegrationTests : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly HttpClient _client;
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;

        public QualificationApiIntegrationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
            _client = factory.CreateClient();

            // Garantir que a base de dados de teste começa limpa
            using var scope = _factory.Services.CreateScope();
            var scopedServices = scope.ServiceProvider;
            var db = scopedServices.GetRequiredService<PiraeusPortContext>();

            Console.WriteLine(">>> Cleaning Qualification table for Integration Tests...");

            try
            {
                var existing = db.Set<DataModel.Model.Qualification.QualificationDataModel>().ToList();
                if (existing.Any())
                {
                    db.RemoveRange(existing);
                    db.SaveChanges();
                    Console.WriteLine($">>> Removed {existing.Count} existing qualifications.");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($">>> ERROR cleaning qualifications: {ex.Message}");
            }
        }

        // ===== TEST 1: Full E2E flow (POST -> GET -> PUT -> DELETE) =====
        [Fact]
        public async Task Post_Get_Put_Delete_Qualification_E2E_Flow()
        {
            // --- 1. POST (Create) ---
            var createDto = new NameQualificationDTO { Name = "Marine Engineering" };
            var postResponse = await _client.PostAsJsonAsync("/api/Qualification", createDto);

            if (postResponse.StatusCode == HttpStatusCode.BadRequest)
                Console.WriteLine($"POST BAD REQUEST BODY: {await postResponse.Content.ReadAsStringAsync()}");

            Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode);
            var created = await postResponse.Content.ReadFromJsonAsync<QualificationDTO>();
            Assert.NotNull(created);
            Assert.StartsWith("QUA", created.Code);
            Assert.Equal("Marine Engineering", created.Name);

            // --- 2. GET (Verify creation) ---
            var getResponse = await _client.GetAsync($"/api/Qualification?code={created.Code}");
            Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
            var fetched = await getResponse.Content.ReadFromJsonAsync<List<QualificationDTO>>();
            Assert.Single(fetched);
            Assert.Equal(created.Code, fetched.First().Code);

            // --- 3. PUT (Update) ---
            var updateDto = new NameQualificationDTO { Name = "Advanced Marine Engineering" };
            var putResponse = await _client.PutAsJsonAsync($"/api/Qualification/{created.Code}", updateDto);

            if (putResponse.StatusCode == HttpStatusCode.BadRequest)
                Console.WriteLine($"PUT BAD REQUEST BODY: {await putResponse.Content.ReadAsStringAsync()}");

            Assert.Equal(HttpStatusCode.OK, putResponse.StatusCode);
            var updated = await putResponse.Content.ReadFromJsonAsync<QualificationDTO>();
            Assert.NotNull(updated);
            Assert.Equal("Advanced Marine Engineering", updated.Name);

            // --- 4. DELETE (Remove) ---
            var deleteResponse = await _client.DeleteAsync($"/api/Qualification/{created.Code}");
            Assert.Equal(HttpStatusCode.NoContent, deleteResponse.StatusCode);

            // --- 5. Verify Deletion ---
            var verifyGet = await _client.GetAsync($"/api/Qualification?code={created.Code}");
            var afterDelete = await verifyGet.Content.ReadFromJsonAsync<List<QualificationDTO>>();
            Assert.Empty(afterDelete);
        }

        // ===== TEST 2: POST (Falha - Nome duplicado) =====
        [Fact]
        public async Task PostQualification_WithDuplicateName_ShouldReturnBadRequest()
        {
            var dto = new NameQualificationDTO { Name = "Port Operations" };

            // Criar a primeira
            var post1 = await _client.PostAsJsonAsync("/api/Qualification", dto);
            Assert.Equal(HttpStatusCode.Created, post1.StatusCode);

            // Tentar criar duplicada
            var post2 = await _client.PostAsJsonAsync("/api/Qualification", dto);
            Assert.Equal(HttpStatusCode.BadRequest, post2.StatusCode);
        }

        // ===== TEST 3: POST (Falha - Nome inválido) =====
        [Fact]
        public async Task PostQualification_WithInvalidName_ShouldReturnBadRequest()
        {
            var dto = new NameQualificationDTO { Name = "Engineering" }; // apenas uma palavra

            var response = await _client.PostAsJsonAsync("/api/Qualification", dto);
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }

        // ===== TEST 4: GET (Sem filtros - retorna todas) =====
        [Fact]
        public async Task GetQualifications_WithNoFilters_ShouldReturnAll()
        {
            // Arrange
            var dto1 = new NameQualificationDTO { Name = "Cargo Handling" };
            var dto2 = new NameQualificationDTO { Name = "Port Logistics" };
            await _client.PostAsJsonAsync("/api/Qualification", dto1);
            await _client.PostAsJsonAsync("/api/Qualification", dto2);

            // Act
            var response = await _client.GetAsync("/api/Qualification");
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);

            var list = await response.Content.ReadFromJsonAsync<List<QualificationDTO>>();
            Assert.True(list.Count >= 2);
        }

        // ===== TEST 5: GET (Com filtro de nome) =====
        [Fact]
        public async Task GetQualifications_WithNameFilter_ShouldReturnFiltered()
        {
            var dto = new NameQualificationDTO { Name = "Advanced Navigation" };
            await _client.PostAsJsonAsync("/api/Qualification", dto);

            var response = await _client.GetAsync("/api/Qualification?name=Advanced");
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);

            var list = await response.Content.ReadFromJsonAsync<List<QualificationDTO>>();
            Assert.True(list.Any(q => q.Name.Contains("Advanced")));
        }

        // ===== TEST 6: PUT (Falha - Não encontrado) =====
        [Fact]
        public async Task PutQualification_WhenNotFound_ShouldReturnNotFound()
        {
            var dto = new NameQualificationDTO { Name = "Updated Name" };
            var response = await _client.PutAsJsonAsync("/api/Qualification/QUA9999999", dto);
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        }

        // ===== TEST 7: DELETE (Falha - Não encontrado) =====
        [Fact]
        public async Task DeleteQualification_WhenNotFound_ShouldReturnNotFound()
        {
            var response = await _client.DeleteAsync("/api/Qualification/QUA9999999");
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        }

        // ===== TEST 8: GET (Base de dados vazia) =====
        [Fact]
        public async Task GetQualifications_WhenDatabaseIsEmpty_ShouldReturnEmptyList()
        {
            // Limpar base
            using (var scope = _factory.Services.CreateScope())
            {
                var scopedServices = scope.ServiceProvider;
                var db = scopedServices.GetRequiredService<PiraeusPortContext>();
                var all = db.Set<DataModel.Model.Qualification.QualificationDataModel>().ToList();
                db.RemoveRange(all);
                db.SaveChanges();
            }

            // Act
            var response = await _client.GetAsync("/api/Qualification");
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);

            var list = await response.Content.ReadFromJsonAsync<List<QualificationDTO>>();
            Assert.Empty(list);
        }
    }
}
*/