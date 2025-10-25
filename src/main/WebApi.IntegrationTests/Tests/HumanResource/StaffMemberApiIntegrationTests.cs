using Application.DTO.HumanResource;
using System.Net;
using System.Net.Http.Json; 


namespace WebApi.IntegrationTests.Tests.HumanResource
{
    // Uses the custom WebApplicationFactory to set up the in-memory test server
    public class StaffMemberApiIntegrationTests : IClassFixture<IntegrationTestsWebApplicationFactory<Program>> 
    {
        private readonly HttpClient _client;
        private const string BaseUrl = "/api/StaffMember";
        private const string ValidNumber = "INT9876543";
        private const string ValidQualCode = "TESTQUAL12";

        public StaffMemberApiIntegrationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _client = factory.CreateClient();
        }

        // Test the full CRUD flow (POST -> GET -> PUT -> DELETE)
        [Fact]
        public async Task Post_Get_Put_Delete_StaffMember_E2E_Flow()
        {
            // --- 1. POST (Create) ---
            var createDto = new StaffMemberDTO
            {
                MecanographicNumber = ValidNumber,
                Name = "E2E Test User",
                Email = "e2e.test@port.com",
                Phone = "911223344",
                CurrentStatus = "Available"
            };

            var postResponse = await _client.PostAsJsonAsync(BaseUrl, createDto);

            // Assert POST: Should return 201 Created
            Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode);
            var createdStaff = await postResponse.Content.ReadFromJsonAsync<StaffMemberDTO>();
            Assert.Equal(ValidNumber, createdStaff.MecanographicNumber);

            // --- 2. GET (Verify Creation) ---
            var getResponse = await _client.GetAsync($"{BaseUrl}/{ValidNumber}");
            
            // Assert GET: Should return 200 OK
            Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
            var fetchedStaff = await getResponse.Content.ReadFromJsonAsync<StaffMemberDTO>();
            Assert.Equal("E2E Test User", fetchedStaff.Name);

            // --- 3. PUT (Update) ---
            var updateDto = new StaffMemberDTO
            {
                MecanographicNumber = ValidNumber,
                Name = "Updated Name", // Change
                Email = "updated.email@port.com",
                Phone = "999888777", // Change
                CurrentStatus = "OnLeave" // Change
            };

            var putResponse = await _client.PutAsJsonAsync($"{BaseUrl}/{ValidNumber}", updateDto);
            
            // Assert PUT: Should return 200 OK
            Assert.Equal(HttpStatusCode.OK, putResponse.StatusCode);
            var updatedStaff = await putResponse.Content.ReadFromJsonAsync<StaffMemberDTO>();
            Assert.Equal("Updated Name", updatedStaff.Name);
            Assert.Equal("OnLeave", updatedStaff.CurrentStatus);

            // --- 4. DELETE (Cleanup) ---
            var deleteResponse = await _client.DeleteAsync($"{BaseUrl}/{ValidNumber}");
            
            // Assert DELETE: Should return 204 No Content
            Assert.Equal(HttpStatusCode.NoContent, deleteResponse.StatusCode);

            // Final Verification: GET should now return 404
            var verifyDeleteResponse = await _client.GetAsync($"{BaseUrl}/{ValidNumber}");
            Assert.Equal(HttpStatusCode.NotFound, verifyDeleteResponse.StatusCode);
        }

        [Fact]
        public async Task Post_DuplicateStaffMember_ShouldReturnBadRequest()
        {
            string number = "DUP1111111";
            var dto = new StaffMemberDTO { MecanographicNumber = number, Name = "Dup", Email = "a@b.c", CurrentStatus = "Available" };
            
            // 1. First call (should succeed)
            await _client.PostAsJsonAsync(BaseUrl, dto);
            
            // 2. Second call (should fail due to ArgumentException from service)
            var response2 = await _client.PostAsJsonAsync(BaseUrl, dto);

            // Assert
            Assert.Equal(HttpStatusCode.BadRequest, response2.StatusCode); // Check for 400 Bad Request
        }
        
        [Fact]
        public async Task Get_NonExistentStaffMember_ShouldReturnNotFound()
        {
            // Act
            var response = await _client.GetAsync($"{BaseUrl}/ZZZ0000000");

            // Assert
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode); // Check for 404 Not Found
        }

        [Fact]
        public async Task AddQualification_ToNonExistentStaffMember_ShouldReturnNotFound()
        {
            // Act
            var response = await _client.PostAsync($"{BaseUrl}/ZZZ0000000/qualification/{ValidQualCode}", null);

            // Assert
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode); // Check for 404 Not Found
        }

        [Fact]
        public async Task AddQualification_WithInvalidQualificationCode_ShouldReturnBadRequest()
        {
            // NOTE: This test requires a valid StaffMember to exist first, but the Qualification code must be invalid.
            // Assuming the test setup/database has a valid StaffMember with number "AXX1000000".
            // Since we don't have control over the in-memory database content for *Qualification*, 
            // we simulate the failure by expecting the service's ArgumentException due to invalid code.
            
            // Setup a guaranteed valid Staff Member first
            string memberNum = "QAL1000000";
            await _client.PostAsJsonAsync(BaseUrl, new StaffMemberDTO { MecanographicNumber = memberNum, Name = "QalUser", Email = "q@l.c", CurrentStatus = "Available" });

            // Act with an invalid code (which will likely not exist in the seeded data)
            string invalidQualCode = "INV9999999"; 
            var response = await _client.PostAsync($"{BaseUrl}/{memberNum}/qualification/{invalidQualCode}", null);

            // Assert: The service throws ArgumentException which the controller catches as 400 Bad Request
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }
    }
}