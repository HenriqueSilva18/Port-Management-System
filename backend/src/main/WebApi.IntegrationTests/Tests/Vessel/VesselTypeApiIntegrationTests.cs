using Application.DTO.Vessel;
using System.Net;
using System.Net.Http;
using System.Net.Http.Json; // This 'using' now works because of Step 2
using System.Threading.Tasks;
using WebApi; // Namespace of your Program.cs/Startup.cs
using Xunit;

namespace WebApi.IntegrationTests.Vessel
{
    public class VesselTypeApiIntegrationTests : IClassFixture<IntegrationTestsWebApplicationFactory<Program>> 
    {
        private readonly HttpClient _client;

        public VesselTypeApiIntegrationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            // Create an HttpClient to make requests to the in-memory server
            _client = factory.CreateClient();
        }

        // This test covers the full End-to-End (E2E) flow: POST -> GET -> PUT
        /* [Fact]
        public async Task Post_Get_Put_VesselType_E2E_Flow()
        {
            // --- 1. POST (Create) ---
            var createDto = new VesselTypeDTO
            {
                Name = "IntegrationTestShip",
                Description = "A ship for testing",
                Capacity = 150,
                MaxRows = 10,
                MaxBays = 10,
                MaxTier = 5
            };

            // Send the POST request
            var postResponse = await _client.PostAsJsonAsync("/api/VesselType", createDto);

            // Assert POST
            Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode); // Check for 201 Created
            var createdVessel = await postResponse.Content.ReadFromJsonAsync<VesselTypeDTO>();
            Assert.Equal("IntegrationTestShip", createdVessel.Name);

            // --- 2. GET (Verify Creation) ---
            // Send a GET request to the new resource's URI
            var getResponse = await _client.GetAsync($"/api/VesselType/{createdVessel.Name}");
            
            // Assert GET
            Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode); // Check for 200 OK
            var fetchedVessel = await getResponse.Content.ReadFromJsonAsync<VesselTypeDTO>();
            Assert.Equal("A ship for testing", fetchedVessel.Description);

            // --- 3. PUT (Update) ---
            var updateDto = new UpdateVesselTypeDTO
            {
                Description = "Updated Description",
                Capacity = 200, // Change the capacity
                MaxRows = 10,
                MaxBays = 10,
                MaxTier = 5
            };

            // Send the PUT request
            var putResponse = await _client.PutAsJsonAsync($"/api/VesselType/{createdVessel.Name}", updateDto);
            
            // Assert PUT
            Assert.Equal(HttpStatusCode.OK, putResponse.StatusCode); // Check for 200 OK
            var updatedVessel = await putResponse.Content.ReadFromJsonAsync<VesselTypeDTO>();
            Assert.Equal("Updated Description", updatedVessel.Description);
            Assert.Equal(200, updatedVessel.Capacity);
        } */

        // Test case for creating a duplicate entry
        /* [Fact]
        public async Task Post_DuplicateVesselType_ShouldReturnBadRequest()
        {
            var dto = new VesselTypeDTO
            {
                Name = "DuplicateTestShip",
                Description = "Desc",
                Capacity = 100, MaxRows = 1, MaxBays = 1, MaxTier = 1
            };
            
            // Act
            // First call (should succeed)
            var response1 = await _client.PostAsJsonAsync("/api/VesselType", dto);
            
            // Second call (should fail)
            var response2 = await _client.PostAsJsonAsync("/api/VesselType", dto);

            // Assert
            Assert.Equal(HttpStatusCode.Created, response1.StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, response2.StatusCode); // Check for 400 Bad Request
        } */
        
        // Test case for requesting a resource that does not exist
        /* [Fact]
        public async Task Get_NonExistentVesselType_ShouldReturnNotFound()
        {
            // Act
            var response = await _client.GetAsync("/api/VesselType/ThisShipDoesNotExist");

            // Assert
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode); // Check for 404 Not Found
        } */
    }
}