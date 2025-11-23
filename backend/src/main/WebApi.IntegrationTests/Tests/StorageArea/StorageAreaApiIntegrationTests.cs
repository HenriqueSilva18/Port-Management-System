/*using Application.DTO.StorageArea;
using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Threading.Tasks;
using WebApi; // Namespace da tua classe Program
using Xunit;

// Nota: Assumimos que o teu projeto de testes tem referência aos projetos Application, WebApi e xunit.
// A classe IntegrationTestsWebApplicationFactory deve estar definida no teu projeto de testes de integração.
namespace WebApi.IntegrationTests.StorageArea
{
    public class StorageAreaApiIntegrationTests : IClassFixture<IntegrationTestsWebApplicationFactory<Program>> 
    {
        private readonly HttpClient _client;
        
        // Factory é usado para configurar e iniciar a aplicação em memória.
        public StorageAreaApiIntegrationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            // Cria um cliente HTTP para fazer requisições ao servidor de teste em memória.
            _client = factory.CreateClient();
        }

        // Este teste cobre o fluxo End-to-End (E2E) completo: POST -> GET -> PUT -> DELETE
        [Fact]
        public async Task Post_Get_Put_Delete_StorageArea_E2E_Flow()
        {
            // --- 1. POST (Criação) ---
            var createDto = new NoIdStorageAreaDTO
            {
                Name = "TestYard",
                Location = "Sector A",
                Type = "Yard", // Assumimos que o tipo é enviado como string
                MaximumCapacityTEUs = 500,
                CurrentOccupancyTEUs = 50 
            };

            // Envia a requisição POST
            var postResponse = await _client.PostAsJsonAsync("/api/StorageArea", createDto);

            // Assert POST: Deve retornar 201 Created
            Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode); 
            
            // Lê o DTO de resposta para obter o ID gerado (StorageAreaDTO)
            var createdArea = await postResponse.Content.ReadFromJsonAsync<StorageAreaDTO>();
            Assert.NotNull(createdArea?.Id);
            string createdId = createdArea.Id!; // O ID gerado é crucial para os próximos passos

            // --- 2. GET (Verifica a Criação) ---
            // Envia uma requisição GET para o recurso recém-criado
            var getResponse = await _client.GetAsync($"/api/StorageArea/{createdId}");
            
            // Assert GET: Deve retornar 200 OK
            Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
            var fetchedArea = await getResponse.Content.ReadFromJsonAsync<StorageAreaDTO>();
            Assert.Equal(createDto.Name, fetchedArea.Name);
            Assert.Equal(50, fetchedArea.CurrentOccupancyTEUs); // Verifica dados iniciais

            // --- 3. PUT (Atualização) ---
            var updateDto = new NoIdStorageAreaDTO
            {
                Name = "UpdatedYard", // O nome também pode ser atualizado
                Location = "Sector B", 
                Type = "Warehouse", // Atualiza o tipo
                MaximumCapacityTEUs = 700, // Aumenta a capacidade
                CurrentOccupancyTEUs = 50 // Mantém ocupação
            };

            // Envia a requisição PUT para o ID
            var putResponse = await _client.PutAsJsonAsync($"/api/StorageArea/{createdId}", updateDto);
            
            // Assert PUT: Deve retornar 200 OK
            Assert.Equal(HttpStatusCode.OK, putResponse.StatusCode); 
            var updatedArea = await putResponse.Content.ReadFromJsonAsync<StorageAreaDTO>();
            Assert.Equal("UpdatedYard", updatedArea.Name);
            Assert.Equal(700, updatedArea.MaximumCapacityTEUs);
            Assert.Equal("Warehouse", updatedArea.Type);

            // --- 4. DELETE (Remoção) ---
            // Envia a requisição DELETE para o ID
            var deleteResponse = await _client.DeleteAsync($"/api/StorageArea/{createdId}");

            // Assert DELETE: Deve retornar 204 No Content
            Assert.Equal(HttpStatusCode.NoContent, deleteResponse.StatusCode);
            
            // Verifica que o recurso foi removido
            var verifyDeleteResponse = await _client.GetAsync($"/api/StorageArea/{createdId}");
            Assert.Equal(HttpStatusCode.NotFound, verifyDeleteResponse.StatusCode);
        }

        // Teste para criação com dados inválidos (e.g., Capacidade máxima <= 0)
        [Fact]
        public async Task Post_StorageAreaWithInvalidCapacity_ShouldReturnBadRequest()
        {
            var invalidDto = new NoIdStorageAreaDTO
            {
                Name = "InvalidArea",
                Location = "Sector Z",
                Type = "Yard",
                MaximumCapacityTEUs = 0, // Capacidade inválida
                CurrentOccupancyTEUs = 0 
            };
            
            // Act
            var response = await _client.PostAsJsonAsync("/api/StorageArea", invalidDto);
            
            // Assert: Deve retornar 400 Bad Request
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode); 
        }
        
        // Teste para requisição de um recurso que não existe
        [Fact]
        public async Task Get_NonExistentStorageArea_ShouldReturnNotFound()
        {
            // Act
            var nonExistentId = "STO9999999"; // Um ID que certamente não existe
            var response = await _client.GetAsync($"/api/StorageArea/{nonExistentId}");

            // Assert: Deve retornar 404 Not Found
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode); 
        }
        
        // Teste para atualizar um recurso que não existe
        [Fact]
        public async Task Put_NonExistentStorageArea_ShouldReturnNotFound()
        {
            var updateDto = new NoIdStorageAreaDTO
            {
                Name = "Updater",
                Location = "Location", 
                Type = "Yard", 
                MaximumCapacityTEUs = 100, 
                CurrentOccupancyTEUs = 0 
            };

            // Act
            var nonExistentId = "STO0000000"; // Outro ID que não existe
            var response = await _client.PutAsJsonAsync($"/api/StorageArea/{nonExistentId}", updateDto);
            
            // Assert: O controller deve retornar 404 NotFound se o serviço retornar null
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode); 
        }
    }
}*/