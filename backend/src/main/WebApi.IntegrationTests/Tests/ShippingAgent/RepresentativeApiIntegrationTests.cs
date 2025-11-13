using System;
using Application.DTO.ShippingAgent;
using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Threading.Tasks;
using WebApi; // Namespace do Program.cs/Startup.cs
using Xunit;
using System.Collections.Generic;
using Domain.Model.Shared;


namespace WebApi.IntegrationTests.ShippingAgent
{
    public class RepresentativeApiIntegrationTests : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly HttpClient _client;
        private readonly string _orgIdentifier = "ORG9876543"; // ID único para este teste

        public RepresentativeApiIntegrationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _client = factory.CreateClient();
        }

        // Helper para criar a Organização base E o seu primeiro Representative
        private async Task<RepresentativeDTO> SeedOrganizationAndFirstRep()
{
    var firstRepDto = new RepresentativeDTO
     {
         CitizenId = "999888777",
         Name = "Rep Fundador",
         Nationality = "Greek",
         Email = "fundador@org.com",
         Phone = "+3012345678"
     };

     var orgDto = new OrganizationRegistrationDTO
     {
         //Identifier = _orgIdentifier, // e.g., "ORG9876543"
         TaxNumber = "987654321", // Ensure this format is valid if TaxNumber VO checks it
         LegalName = "E2E Test Org",
         AlternativeName = "E2E",
         Street = "Test Street 123",
         PostalCode = "1234-567", // Ensure this format is valid if Address VO checks it
         City = "Porto", // <-- ADDED Sample City
         Country = "Portugal", // <-- ADDED Sample Country
         Representatives = new List<RepresentativeDTO> { firstRepDto }
     };

     // Send the POST request
     var postResponse = await _client.PostAsJsonAsync("/api/Organization", orgDto);

     // If it fails, read the response body for detailed validation errors
     if (postResponse.StatusCode != HttpStatusCode.Created)
     {
         var errorContent = await postResponse.Content.ReadAsStringAsync();
         Console.WriteLine($"SEED FAILED ({postResponse.StatusCode}): {errorContent}"); // Print error details

         // Attempt cleanup/retry
         await _client.DeleteAsync($"/api/Organization/{_orgIdentifier}");
         postResponse = await _client.PostAsJsonAsync("/api/Organization", orgDto);

         if (postResponse.StatusCode != HttpStatusCode.Created)
         {
              var errorContent2 = await postResponse.Content.ReadAsStringAsync();
              Console.WriteLine($"SEED FAILED AGAIN ({postResponse.StatusCode}): {errorContent2}");
         }
     }

     // Use Assert.True for better failure messages indicating the expected/actual codes
     Assert.True(HttpStatusCode.Created == postResponse.StatusCode,
         $"Expected status code Created ({(int)HttpStatusCode.Created}) but received {postResponse.StatusCode} ({(int)postResponse.StatusCode}). Response: {await postResponse.Content.ReadAsStringAsync()}");

     return firstRepDto;
}

        // Este teste cobre o fluxo completo: POST -> GET -> PUT -> DELETE
        /*[Fact]
        public async Task Post_Get_Put_Delete_Representative_E2E_Flow()
        {
            // --- 0. Setup (Criar a Organização "pai") ---
            var rep1 = await SeedOrganizationAndFirstRep();
            string rep2_CitizenId = "222333444";

            // --- 1. POST (Create Rep 2) ---
            var createDto = new RepresentativeDTO
            {
                CitizenId = rep2_CitizenId,
                Name = "Rep Adicional",
                Nationality = "German",
                Email = "rep2@org.com",
                Phone = "+49123456"
            };
            string urlPost = $"/api/Organization/{_orgIdentifier}/Representative";

            // Envia o POST
            var postResponse = await _client.PostAsJsonAsync(urlPost, createDto);

            // Assert POST
            Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode);
            var createdRep = await postResponse.Content.ReadFromJsonAsync<RepresentativeDTO>();
            Assert.Equal(rep2_CitizenId, createdRep.CitizenId);
            Assert.Equal("Rep Adicional", createdRep.Name);


            // --- 2. GET (Verify Rep 2 Creation) ---
            string urlGet = $"/api/Organization/{_orgIdentifier}/Representative/{rep2_CitizenId}";
            var getResponse = await _client.GetAsync(urlGet);

            // Assert GET
            Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
            var fetchedRep = await getResponse.Content.ReadFromJsonAsync<RepresentativeDTO>();
            Assert.Equal("rep2@org.com", fetchedRep.Email);


            // --- 3. PUT (Update Rep 2) ---
            var updateDto = new RepresentativeDTO
            {
                CitizenId = rep2_CitizenId,
                Email = "rep2-updated@org.com", // Email atualizado
                Phone = "+49654321", // Telefone atualizado
                Name = "Rep Adicional", // Restantes dados (não são atualizados pelo PUT)
                Nationality = "German" // Restantes dados
            };
            string urlPut = $"/api/Organization/{_orgIdentifier}/Representative/{rep2_CitizenId}";
            
            // Envia o PUT
            var putResponse = await _client.PutAsJsonAsync(urlPut, updateDto);

            // Assert PUT (PUT retorna 204 NoContent)
            Assert.Equal(HttpStatusCode.NoContent, putResponse.StatusCode);


            // --- 4. GET (Verify Rep 2 Update) ---
            var getResponseAfterPut = await _client.GetAsync(urlGet);
            Assert.Equal(HttpStatusCode.OK, getResponseAfterPut.StatusCode);
            var updatedRep = await getResponseAfterPut.Content.ReadFromJsonAsync<RepresentativeDTO>();
            Assert.Equal("rep2-updated@org.com", updatedRep.Email); // Verifica o email atualizado
            Assert.Equal("+49654321", updatedRep.Phone); // Verifica o telefone atualizado


            // --- 5. DELETE (Deactivate Rep 2) ---
            string urlDelete = $"/api/Organization/{_orgIdentifier}/Representative/{rep2_CitizenId}";
            var deleteResponse = await _client.DeleteAsync(urlDelete);

            // Assert DELETE
            Assert.Equal(HttpStatusCode.NoContent, deleteResponse.StatusCode);


            // --- 6. GET (Verify Rep 2 Deletion) ---
            var getResponseAfterDelete = await _client.GetAsync(urlGet);
            Assert.Equal(HttpStatusCode.NotFound, getResponseAfterDelete.StatusCode);
        }*/

        // Teste de regra de negócio (Não pode apagar o último Rep)
        /*[Fact]
        public async Task Delete_LastRepresentative_ShouldReturnBadRequest()
        {
            // --- 0. Setup (Criar a Org só com Rep1) ---
            var rep1 = await SeedOrganizationAndFirstRep();
            string urlDelete = $"/api/Organization/{_orgIdentifier}/Representative/{rep1.CitizenId}";

            // Act
            // Tenta apagar o Rep 1 (que é o último)
            var deleteResponse = await _client.DeleteAsync(urlDelete);

            // Assert
            // Deve falhar com 400 Bad Request
            Assert.Equal(HttpStatusCode.BadRequest, deleteResponse.StatusCode);
        }*/

        // Teste de falha (Criar duplicado)
        /*[Fact]
        public async Task Post_DuplicateRepresentative_ShouldReturnBadRequest()
        {
             // --- 0. Setup (Criar a Org com Rep1) ---
            var rep1 = await SeedOrganizationAndFirstRep(); // rep1.CitizenId = "999888777"
            
            var createDto = new RepresentativeDTO
            {
                CitizenId = rep1.CitizenId, // Mesmo ID
                Name = "Tentativa Duplicada",
                Email = "duplicado@org.com",
                Phone = "+111",
                Nationality = "Test"
            };
            string urlPost = $"/api/Organization/{_orgIdentifier}/Representative";

            // Act
            // Tenta criar um Rep com o mesmo CitizenId
            var postResponse = await _client.PostAsJsonAsync(urlPost, createDto);

            // Assert
            // Deve falhar com 400 Bad Request
            Assert.Equal(HttpStatusCode.BadRequest, postResponse.StatusCode);
        }*/
    }
}