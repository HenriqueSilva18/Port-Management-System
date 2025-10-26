using Application.DTO.HumanResource;
using Application.DTO.Qualification;
using System.Collections.Generic;
using System.Net;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Xunit;
using WebApi.IntegrationTests; // IMPORTANTE: para o factory
using WebApi;                  // Program

namespace WebApi.IntegrationTests.Tests.HumanResource
{
    public class StaffMemberApiIntegrationTests : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly HttpClient _client;
        private const string BaseUrl = "api/StaffMember";
        private const string ValidNumber = "ABC1234567";
        private const string ValidQualCode = "OPE1234567";
        private const string NonExistentNumber = "XYZ9999999";

        private readonly JsonSerializerOptions _options = new JsonSerializerOptions
        {
            PropertyNameCaseInsensitive = true
        };

        public StaffMemberApiIntegrationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _client = factory.CreateClient();
        }

        private static StringContent GetJsonContent(object obj)
        {
            var json = JsonSerializer.Serialize(obj);
            return new StringContent(json, Encoding.UTF8, "application/json");
        }

        // ---------------------------------------------------------------------
        // 1. POST (Create)
        // ---------------------------------------------------------------------
        [Fact]
        public async Task Post_CreateStaffMember_WithValidData_ReturnsCreated()
        {
            var createDto = new StaffMemberDTO
            {
                MecanographicNumber = ValidNumber,
                Name = "Test User",
                Email = "test@port.com",
                Phone = "912345678",
                CurrentStatus = "Available",
                Qualifications = new List<QualificationDTO>()
            };

            var response = await _client.PostAsync(BaseUrl, GetJsonContent(createDto));

            Assert.Equal(HttpStatusCode.Created, response.StatusCode);
            Assert.Contains($"{BaseUrl}/{ValidNumber}", response.Headers.Location.ToString());

            var body = await response.Content.ReadAsStringAsync();
            var returned = JsonSerializer.Deserialize<StaffMemberDTO>(body, _options);
            Assert.Equal(ValidNumber, returned.MecanographicNumber);
        }

        [Fact]
        public async Task Post_CreateStaffMember_WithInvalidDomainData_ReturnsBadRequest()
        {
            var invalidDto = new StaffMemberDTO
            {
                MecanographicNumber = "TXY1111111",
                Name = "Invalid User",
                Email = "bad-email",
                CurrentStatus = "Available"
            };

            var response = await _client.PostAsync(BaseUrl, GetJsonContent(invalidDto));

            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

            var responseString = await response.Content.ReadAsStringAsync();
            Assert.Contains("Email must be in a valid format", responseString);
        }

        [Fact]
        public async Task Post_CreateStaffMember_WhenAlreadyExists_ReturnsBadRequest()
        {
            var duplicateDto = new StaffMemberDTO
            {
                MecanographicNumber = ValidNumber,
                Name = "Duplicate User",
                Email = "dup@port.com",
                CurrentStatus = "Available"
            };

            await _client.PostAsync(BaseUrl, GetJsonContent(duplicateDto));
            var response = await _client.PostAsync(BaseUrl, GetJsonContent(duplicateDto));

            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            var responseString = await response.Content.ReadAsStringAsync();
            Assert.Contains($"Staff member with number '{ValidNumber}' already exists.", responseString);
        }

        // ---------------------------------------------------------------------
        // 2. GET (Read)
        // ---------------------------------------------------------------------
        [Fact]
        public async Task GetByNumber_WhenExists_ReturnsOk()
        {
            var setupDto = new StaffMemberDTO
            {
                MecanographicNumber = ValidNumber,
                Name = "Setup",
                Email = "setup@port.com",
                CurrentStatus = "Available"
            };
            await _client.PostAsync(BaseUrl, GetJsonContent(setupDto));

            var response = await _client.GetAsync($"{BaseUrl}/{ValidNumber}");

            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var responseString = await response.Content.ReadAsStringAsync();
            var returnedDto = JsonSerializer.Deserialize<StaffMemberDTO>(responseString, _options);
            Assert.Equal(ValidNumber, returnedDto.MecanographicNumber);
        }

        [Fact]
        public async Task GetByNumber_WhenNotFound_ReturnsNotFound()
        {
            var response = await _client.GetAsync($"{BaseUrl}/{NonExistentNumber}");

            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
            var responseString = await response.Content.ReadAsStringAsync();
            Assert.Contains($"Staff Member with number '{NonExistentNumber}' not found.", responseString);
        }

        [Fact]
        public async Task GetStaffMembers_ReturnsOkAndList()
        {
            var setupDto = new StaffMemberDTO
            {
                MecanographicNumber = "DUM1111111",
                Name = "Dummy",
                Email = "dummy@port.com",
                CurrentStatus = "Available"
            };
            await _client.PostAsync(BaseUrl, GetJsonContent(setupDto));

            var response = await _client.GetAsync(BaseUrl);

            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var responseString = await response.Content.ReadAsStringAsync();
            var list = JsonSerializer.Deserialize<List<StaffMemberDTO>>(responseString, _options);
            Assert.NotNull(list);
            Assert.True(list.Count >= 1);
        }

        // ---------------------------------------------------------------------
        // 3. PUT (Update)
        // ---------------------------------------------------------------------
        [Fact]
        public async Task Put_UpdateStaffMember_WhenExistsAndValid_ReturnsOk()
        {
            var setupDto = new StaffMemberDTO
            {
                MecanographicNumber = ValidNumber,
                Name = "Old Name",
                Email = "old@port.com",
                CurrentStatus = "Available"
            };
            await _client.PostAsync(BaseUrl, GetJsonContent(setupDto));

            var updateDto = new StaffMemberDTO { Name = "Updated Name", CurrentStatus = "OnLeave" };

            var response = await _client.PutAsync($"{BaseUrl}/{ValidNumber}", GetJsonContent(updateDto));

            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var responseString = await response.Content.ReadAsStringAsync();
            var returnedDto = JsonSerializer.Deserialize<StaffMemberDTO>(responseString, _options);
            Assert.Equal("Updated Name", returnedDto.Name);
            Assert.Equal("OnLeave", returnedDto.CurrentStatus);
        }

        [Fact]
        public async Task Put_UpdateStaffMember_WhenNotFound_ReturnsNotFound()
        {
            var updateDto = new StaffMemberDTO { Name = "Non Existent Update" };

            var response = await _client.PutAsync($"{BaseUrl}/{NonExistentNumber}", GetJsonContent(updateDto));

            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
            var responseString = await response.Content.ReadAsStringAsync();
            Assert.Contains($"Staff Member with number '{NonExistentNumber}' not found.", responseString);
        }

        [Fact]
        public async Task Put_UpdateStaffMember_WithInvalidDomainData_ReturnsBadRequest()
        {
            var setupDto = new StaffMemberDTO
            {
                MecanographicNumber = ValidNumber,
                Name = "Test",
                Email = "test@port.com",
                CurrentStatus = "Available"
            };
            await _client.PostAsync(BaseUrl, GetJsonContent(setupDto));

            var invalidUpdate = new StaffMemberDTO { Email = "invalid_email_format" };

            var response = await _client.PutAsync($"{BaseUrl}/{ValidNumber}", GetJsonContent(invalidUpdate));

            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            var responseString = await response.Content.ReadAsStringAsync();
            Assert.Contains("Email must be in a valid format", responseString);
        }

        // ---------------------------------------------------------------------
        // 4. DELETE
        // ---------------------------------------------------------------------
        [Fact]
        public async Task DeleteStaffMember_WhenExists_ReturnsNoContent()
        {
            var numberToDelete = "DEL3333333";
            var setupDto = new StaffMemberDTO
            {
                MecanographicNumber = numberToDelete,
                Name = "To Delete",
                Email = "del@port.com",
                CurrentStatus = "Available"
            };
            await _client.PostAsync(BaseUrl, GetJsonContent(setupDto));

            var response = await _client.DeleteAsync($"{BaseUrl}/{numberToDelete}");

            Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

            var getResponse = await _client.GetAsync($"{BaseUrl}/{numberToDelete}");
            Assert.Equal(HttpStatusCode.NotFound, getResponse.StatusCode);
        }

        [Fact]
        public async Task DeleteStaffMember_WhenNotFound_ReturnsNotFound()
        {
            var response = await _client.DeleteAsync($"{BaseUrl}/{NonExistentNumber}");

            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
            var responseString = await response.Content.ReadAsStringAsync();
            Assert.Contains($"Staff Member with number '{NonExistentNumber}' not found.", responseString);
        }

        // ---------------------------------------------------------------------
        // 5. QUALIFICATIONS
        // ---------------------------------------------------------------------
        [Fact]
        public async Task Put_AddQualification_WhenSuccessful_ReturnsOk()
        {
            var setupS1 = new StaffMemberDTO
            {
                MecanographicNumber = ValidNumber,
                Name = "Qual Test",
                Email = "qual@port.com",
                CurrentStatus = "Available"
            };
            await _client.PostAsync(BaseUrl, GetJsonContent(setupS1));

            var response = await _client.PutAsync($"{BaseUrl}/{ValidNumber}/qualification/{ValidQualCode}", null);

            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var responseString = await response.Content.ReadAsStringAsync();
            var returnedDto = JsonSerializer.Deserialize<StaffMemberDTO>(responseString, _options);
            Assert.Contains(returnedDto.Qualifications, q => q.Code == ValidQualCode);
        }

        [Fact]
        public async Task Put_AddQualification_WhenStaffMemberNotFound_ReturnsNotFound()
        {
            var response = await _client.PutAsync($"{BaseUrl}/{NonExistentNumber}/qualification/{ValidQualCode}", null);

            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        }

        [Fact]
        public async Task Delete_RemoveQualification_WhenSuccessful_ReturnsOk()
        {
            var setupS1 = new StaffMemberDTO
            {
                MecanographicNumber = ValidNumber,
                Name = "Qual Test",
                Email = "qual@port.com",
                CurrentStatus = "Available"
            };
            await _client.PostAsync(BaseUrl, GetJsonContent(setupS1));
            await _client.PutAsync($"{BaseUrl}/{ValidNumber}/qualification/{ValidQualCode}", null);

            var response = await _client.DeleteAsync($"{BaseUrl}/{ValidNumber}/qualification/{ValidQualCode}");

            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var responseString = await response.Content.ReadAsStringAsync();
            var returnedDto = JsonSerializer.Deserialize<StaffMemberDTO>(responseString, _options);
            Assert.DoesNotContain(returnedDto.Qualifications, q => q.Code == ValidQualCode);
        }
    }
}
