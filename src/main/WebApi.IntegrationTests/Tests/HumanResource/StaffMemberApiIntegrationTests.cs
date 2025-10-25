/*using Application.DTO.HumanResource;
using Application.DTO.Qualification;
using Microsoft.AspNetCore.Mvc.Testing; // Importante para WebApplicationFactory
using System.Collections.Generic;
using System.Net;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Xunit;
using WebApi; // Namespace onde está a sua classe Startup

namespace WebApi.IntegrationTests.Tests.HumanResource
{
    // Usa WebApplicationFactory<Startup> diretamente.
    // Trocámos IClassFixture<CustomWebApplicationFactory<Startup>> por IClassFixture<WebApplicationFactory<Startup>>
    public class StaffMemberApiIntegrationTests : IClassFixture<WebApplicationFactory<Startup>>
    {
        private readonly HttpClient _client;
        private const string BaseUrl = "api/StaffMember";
        private const string ValidNumber = "ABC1234567";
        private const string ValidQualCode = "OPE1234567";
        private const string NonExistentNumber = "XYZ9999999";

        // Opções de Serialização para garantir que os nomes das propriedades correspondem ao C#
        private readonly JsonSerializerOptions _options = new JsonSerializerOptions
        {
            PropertyNameCaseInsensitive = true
        };

        // O construtor recebe a WebApplicationFactory<Startup>
        public StaffMemberApiIntegrationTests(WebApplicationFactory<Startup> factory)
        {
            // Cria um HttpClient que usa o servidor de teste
            _client = factory.CreateClient();
        }

        // Helper para criar conteúdo JSON
        private static StringContent GetJsonContent(object obj)
        {
            var json = JsonSerializer.Serialize(obj);
            return new StringContent(json, Encoding.UTF8, "application/json");
        }

        // ---------------------------------------------------------------------
        // 1. POST (Create) Tests
        // ---------------------------------------------------------------------

        [Fact]
        public async Task Post_CreateStaffMember_WithValidData_ReturnsCreated()
        {
            // Arrange
            var createDto = new StaffMemberDTO
            {
                MecanographicNumber = ValidNumber,
                Name = "Test User",
                Email = "test@port.com",
                Phone = "912345678",
                CurrentStatus = "Available",
                Qualifications = new List<QualificationDTO>()
            };
            
            // Act
            var response = await _client.PostAsync(BaseUrl, GetJsonContent(createDto));

            // Assert
            Assert.Equal(HttpStatusCode.Created, response.StatusCode); // 201
            
            // Verifica o Location Header (para onde o recurso pode ser obtido)
            Assert.Contains($"{BaseUrl}/{ValidNumber}", response.Headers.Location.ToString());
            
            var responseString = await response.Content.ReadAsStringAsync();
            var returnedDto = JsonSerializer.Deserialize<StaffMemberDTO>(responseString, _options);
            Assert.Equal(ValidNumber, returnedDto.MecanographicNumber);
        }

        [Fact]
        public async Task Post_CreateStaffMember_WithInvalidDomainData_ReturnsBadRequest()
        {
            // Arrange - Email Inválido
            var invalidDto = new StaffMemberDTO
            {
                MecanographicNumber = "TXY1111111",
                Name = "Invalid User",
                Email = "bad-email", // Vai falhar a validação de domínio
                CurrentStatus = "Available"
            };

            // Act
            var response = await _client.PostAsync(BaseUrl, GetJsonContent(invalidDto));

            // Assert
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode); // 400
            var responseString = await response.Content.ReadAsStringAsync();
            // Verifica se a mensagem de erro da ArgumentException do serviço/domínio foi retornada
            Assert.Contains("Email must be in a valid format", responseString); 
        }

        [Fact]
        public async Task Post_CreateStaffMember_WhenAlreadyExists_ReturnsBadRequest()
        {
            // Arrange
            var duplicateDto = new StaffMemberDTO
            {
                MecanographicNumber = ValidNumber, 
                Name = "Duplicate User",
                Email = "dup@port.com",
                CurrentStatus = "Available"
            };
            
            // SETUP: Criar o item uma primeira vez (para que o teste falhe na segunda tentativa)
            await _client.PostAsync(BaseUrl, GetJsonContent(duplicateDto));

            // Act - Tentar criar novamente
            var response = await _client.PostAsync(BaseUrl, GetJsonContent(duplicateDto));

            // Assert
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode); // 400
            var responseString = await response.Content.ReadAsStringAsync();
            Assert.Contains($"Staff member with number '{ValidNumber}' already exists.", responseString);
        }

        // ---------------------------------------------------------------------
        // 2. GET (Read) Tests
        // ---------------------------------------------------------------------

        [Fact]
        public async Task GetByNumber_WhenExists_ReturnsOk()
        {
            // SETUP: Garantir que o StaffMember existe
            var setupDto = new StaffMemberDTO { MecanographicNumber = ValidNumber, Name = "Setup", Email = "setup@port.com", CurrentStatus = "Available" };
            await _client.PostAsync(BaseUrl, GetJsonContent(setupDto));
            
            // Act
            var response = await _client.GetAsync($"{BaseUrl}/{ValidNumber}");

            // Assert
            Assert.Equal(HttpStatusCode.OK, response.StatusCode); // 200
            var responseString = await response.Content.ReadAsStringAsync();
            var returnedDto = JsonSerializer.Deserialize<StaffMemberDTO>(responseString, _options);
            Assert.Equal(ValidNumber, returnedDto.MecanographicNumber);
        }

        [Fact]
        public async Task GetByNumber_WhenNotFound_ReturnsNotFound()
        {
            // Act
            var response = await _client.GetAsync($"{BaseUrl}/{NonExistentNumber}");

            // Assert
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode); // 404
            var responseString = await response.Content.ReadAsStringAsync();
            Assert.Contains($"Staff Member with number '{NonExistentNumber}' not found.", responseString);
        }
        
        [Fact]
        public async Task GetStaffMembers_ReturnsOkAndList()
        {
            // SETUP: Garantir que pelo menos um StaffMember existe
            var setupDto = new StaffMemberDTO { MecanographicNumber = "DUM1111111", Name = "Dummy", Email = "dummy@port.com", CurrentStatus = "Available" };
            await _client.PostAsync(BaseUrl, GetJsonContent(setupDto));
            
            // Act - Sem filtros
            var response = await _client.GetAsync(BaseUrl);

            // Assert
            Assert.Equal(HttpStatusCode.OK, response.StatusCode); // 200
            var responseString = await response.Content.ReadAsStringAsync();
            var list = JsonSerializer.Deserialize<List<StaffMemberDTO>>(responseString, _options);
            Assert.NotNull(list);
            Assert.True(list.Count >= 1); // Deve conter pelo menos o item que acabamos de criar
        }

        // ---------------------------------------------------------------------
        // 3. PUT (Update) Tests
        // ---------------------------------------------------------------------

        [Fact]
        public async Task Put_UpdateStaffMember_WhenExistsAndValid_ReturnsOk()
        {
            // SETUP: Garantir que o StaffMember existe
            var setupDto = new StaffMemberDTO { MecanographicNumber = ValidNumber, Name = "Old Name", Email = "old@port.com", CurrentStatus = "Available" };
            await _client.PostAsync(BaseUrl, GetJsonContent(setupDto));
            
            // Arrange
            var updateDto = new StaffMemberDTO { Name = "Updated Name", CurrentStatus = "OnLeave" };

            // Act
            var response = await _client.PutAsync($"{BaseUrl}/{ValidNumber}", GetJsonContent(updateDto));

            // Assert
            Assert.Equal(HttpStatusCode.OK, response.StatusCode); // 200
            var responseString = await response.Content.ReadAsStringAsync();
            var returnedDto = JsonSerializer.Deserialize<StaffMemberDTO>(responseString, _options);
            Assert.Equal("Updated Name", returnedDto.Name);
            Assert.Equal("OnLeave", returnedDto.CurrentStatus);
        }

        [Fact]
        public async Task Put_UpdateStaffMember_WhenNotFound_ReturnsNotFound()
        {
            // Arrange
            var updateDto = new StaffMemberDTO { Name = "Non Existent Update" };

            // Act
            var response = await _client.PutAsync($"{BaseUrl}/{NonExistentNumber}", GetJsonContent(updateDto));

            // Assert
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode); // 404
            var responseString = await response.Content.ReadAsStringAsync();
            Assert.Contains($"Staff Member with number '{NonExistentNumber}' not found.", responseString);
        }
        
        [Fact]
        public async Task Put_UpdateStaffMember_WithInvalidDomainData_ReturnsBadRequest()
        {
            // SETUP: Garantir que o StaffMember existe
            var setupDto = new StaffMemberDTO { MecanographicNumber = ValidNumber, Name = "Test", Email = "test@port.com", CurrentStatus = "Available" };
            await _client.PostAsync(BaseUrl, GetJsonContent(setupDto));
            
            // Arrange - Tentativa de mudar para email inválido
            var invalidUpdate = new StaffMemberDTO { Email = "invalid_email_format" };

            // Act
            var response = await _client.PutAsync($"{BaseUrl}/{ValidNumber}", GetJsonContent(invalidUpdate));

            // Assert
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode); // 400
            var responseString = await response.Content.ReadAsStringAsync();
            Assert.Contains("Email must be in a valid format", responseString); 
        }

        // ---------------------------------------------------------------------
        // 4. DELETE Tests
        // ---------------------------------------------------------------------

        [Fact]
        public async Task DeleteStaffMember_WhenExists_ReturnsNoContent()
        {
            // SETUP: Criar um item para ser eliminado
            var numberToDelete = "DEL3333333";
            var setupDto = new StaffMemberDTO { MecanographicNumber = numberToDelete, Name = "To Delete", Email = "del@port.com", CurrentStatus = "Available" };
            await _client.PostAsync(BaseUrl, GetJsonContent(setupDto));

            // Act
            var response = await _client.DeleteAsync($"{BaseUrl}/{numberToDelete}");

            // Assert
            Assert.Equal(HttpStatusCode.NoContent, response.StatusCode); // 204
            
            // VERIFICAÇÃO: Tentar obter o item eliminado deve retornar 404
            var getResponse = await _client.GetAsync($"{BaseUrl}/{numberToDelete}");
            Assert.Equal(HttpStatusCode.NotFound, getResponse.StatusCode); 
        }

        [Fact]
        public async Task DeleteStaffMember_WhenNotFound_ReturnsNotFound()
        {
            // Act
            var response = await _client.DeleteAsync($"{BaseUrl}/{NonExistentNumber}");

            // Assert
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode); // 404
            var responseString = await response.Content.ReadAsStringAsync();
            Assert.Contains($"Staff Member with number '{NonExistentNumber}' not found.", responseString);
        }
        
        // ---------------------------------------------------------------------
        // 5. QUALIFICATION Management Tests (PUT / DELETE)
        // ---------------------------------------------------------------------

        [Fact]
        public async Task Put_AddQualification_WhenSuccessful_ReturnsOk()
        {
            // SETUP: Garantir StaffMember (S1) existe
            var setupS1 = new StaffMemberDTO { MecanographicNumber = ValidNumber, Name = "Qual Test", Email = "qual@port.com", CurrentStatus = "Available" };
            await _client.PostAsync(BaseUrl, GetJsonContent(setupS1));
            // NOTA: Para que este teste funcione, a Qualification com código ValidQualCode deve existir no DB do ambiente de teste.

            // Act - Adicionar qualificação
            var response = await _client.PutAsync($"{BaseUrl}/{ValidNumber}/qualification/{ValidQualCode}", null);

            // Assert
            Assert.Equal(HttpStatusCode.OK, response.StatusCode); // 200
            var responseString = await response.Content.ReadAsStringAsync();
            var returnedDto = JsonSerializer.Deserialize<StaffMemberDTO>(responseString, _options);
            // Verifica se a lista de Qualifications no DTO retornado contém a qualificação adicionada
            Assert.Contains(returnedDto.Qualifications, q => q.Code == ValidQualCode);
        }

        [Fact]
        public async Task Put_AddQualification_WhenStaffMemberNotFound_ReturnsNotFound()
        {
            // Act
            var response = await _client.PutAsync($"{BaseUrl}/{NonExistentNumber}/qualification/{ValidQualCode}", null);

            // Assert
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode); // 404
        }
        
        [Fact]
        public async Task Delete_RemoveQualification_WhenSuccessful_ReturnsOk()
        {
            // SETUP: Garantir StaffMember (S1) existe e tem a Qualification (Q1)
            var setupS1 = new StaffMemberDTO { MecanographicNumber = ValidNumber, Name = "Qual Test", Email = "qual@port.com", CurrentStatus = "Available" };
            await _client.PostAsync(BaseUrl, GetJsonContent(setupS1));
            // Adicionar a qualificação primeiro (para garantir que está lá para ser removida)
            await _client.PutAsync($"{BaseUrl}/{ValidNumber}/qualification/{ValidQualCode}", null);

            // Act - Remover a qualificação
            var response = await _client.DeleteAsync($"{BaseUrl}/{ValidNumber}/qualification/{ValidQualCode}");

            // Assert
            Assert.Equal(HttpStatusCode.OK, response.StatusCode); // 200
            var responseString = await response.Content.ReadAsStringAsync();
            var returnedDto = JsonSerializer.Deserialize<StaffMemberDTO>(responseString, _options);
            // Verifica se a lista de Qualifications no DTO retornado NÃO contém a qualificação removida
            Assert.DoesNotContain(returnedDto.Qualifications, q => q.Code == ValidQualCode);
        }
    }
}*/