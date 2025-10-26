/*
using Application.DTO.Resource;
using System.Collections.Generic; // <--- ADDED
using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Text;
using System.Threading.Tasks;
using WebApi;
using Xunit;

namespace WebApi.IntegrationTests.Resource
{
    public class PhysicalResourceApiIntegrationTests : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly HttpClient _client;

        public PhysicalResourceApiIntegrationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _client = factory.CreateClient();
        }

        [Fact]
        public async Task Post_Search_Put_ChangeStatus_E2E_FlowAsync() // Added Async to name
        {
            // --- 1. POST (Create) ---
            var createDto = new NewPhysicalResourceDTO
            {
                Description = "IntegrationTestCrane",
                Type = "CRANE",
                ContainersPerHour = 150,
                SetupTimeMinutes = 5,
                AssignedArea = "Dock A",
                RequiredQualifications = new List<string> { "OPE1234567" }
            };

            var postResponse = await _client.PostAsJsonAsync("/api/PhysicalResource", createDto);
            Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode);
            var createdResource = await postResponse.Content.ReadFromJsonAsync<PhysicalResourceDTO>();
            Assert.NotNull(createdResource);
            Assert.Equal("IntegrationTestCrane", createdResource!.Description);
            Assert.Equal("CRANE", createdResource.Type);

            // --- 2. Search (GET) ---
            var searchResponse = await _client.GetAsync($"/api/PhysicalResource?code={createdResource.Code}");
            Assert.Equal(HttpStatusCode.OK, searchResponse.StatusCode);
            var searchResults = await searchResponse.Content.ReadFromJsonAsync<List<PhysicalResourceDTO>>();
            Assert.NotNull(searchResults);
            Assert.Single(searchResults);

            // --- 3. PUT (Update) ---
            var updateDto = new UpdatePhysicalResourceDTO
            {
                Description = "Updated Crane",
                Status = "MAINTENANCE",
                SetupTimeMinutes = 10,
                AssignedArea = "Dock B",
                ContainersPerHour = 200,
                StatusChangeReason = "Maintenance required"
            };

            var putResponse = await _client.PutAsJsonAsync($"/api/PhysicalResource/{createdResource.Code}", updateDto);
            Assert.Equal(HttpStatusCode.OK, putResponse.StatusCode);
            var updatedResource = await putResponse.Content.ReadFromJsonAsync<PhysicalResourceDTO>();
            Assert.NotNull(updatedResource);
            Assert.Equal("Updated Crane", updatedResource!.Description);
            Assert.Equal("MAINTENANCE", updatedResource.Status);

            // --- 4. PATCH (Change Status) ---
            var patchResponse = await _client.PatchAsync($"/api/PhysicalResource/{createdResource.Code}/status?newStatus=INACTIVE&reason=Deactivated", new StringContent(""));
            Assert.Equal(HttpStatusCode.NoContent, patchResponse.StatusCode);
        }

        [Fact]
        public async Task Post_DuplicateResource_ShouldCreateTwoDistinctResourcesAsync() // Corrected logic and name
        {
            var dto = new NewPhysicalResourceDTO
            {
                Description = "DuplicateTestCrane",
                Type = "CRANE",
                ContainersPerHour = 100,
                SetupTimeMinutes = 5
            };

            // First POST should succeed
            var response1 = await _client.PostAsJsonAsync("/api/PhysicalResource", dto);
            Assert.Equal(HttpStatusCode.Created, response1.StatusCode);
            var created1 = await response1.Content.ReadFromJsonAsync<PhysicalResourceDTO>();
            Assert.NotNull(created1);

            // Second POST with same data should also succeed, but create a distinct resource (due to new auto-generated code)
            var response2 = await _client.PostAsJsonAsync("/api/PhysicalResource", dto);
            Assert.Equal(HttpStatusCode.Created, response2.StatusCode);
            var created2 = await response2.Content.ReadFromJsonAsync<PhysicalResourceDTO>();
            Assert.NotNull(created2);
            
            // Assert they are distinct resources (different codes)
            Assert.NotEqual(created1!.Code, created2!.Code);
        }

        [Fact]
        public async Task Post_Truck_ShouldCreateSuccessfullyAsync() // Added Async to name
        {
            var dto = new NewPhysicalResourceDTO
            {
                Description = "Yard Truck",
                Type = "TRUCK",
                ContainersPerTrip = 3,
                AvgSpeedPerHour = 25.5,
                SetupTimeMinutes = 2
            };

            var response = await _client.PostAsJsonAsync("/api/PhysicalResource", dto);
            Assert.Equal(HttpStatusCode.Created, response.StatusCode);
            var created = await response.Content.ReadFromJsonAsync<PhysicalResourceDTO>();
            Assert.NotNull(created);
            Assert.Equal("Yard Truck", created!.Description);
            Assert.Equal("TRUCK", created.Type);
            Assert.Equal(3, created.ContainersPerTrip);
        }

        [Fact]
        public async Task Search_NonExistentResource_ShouldReturnEmptyListAsync() // Added Async to name
        {
            var response = await _client.GetAsync("/api/PhysicalResource?code=RES9999999");

            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var results = await response.Content.ReadFromJsonAsync<List<PhysicalResourceDTO>>();
            Assert.NotNull(results);
            Assert.Empty(results);
        }

        [Fact]
        public async Task ChangeStatus_WithInactiveStatusAndNoReason_ShouldReturnBadRequestAsync() // Added Async to name
        {
            // First create a resource
            var createDto = new NewPhysicalResourceDTO
            {
                Description = "Test Crane",
                Type = "CRANE",
                ContainersPerHour = 100,
                SetupTimeMinutes = 5
            };
            var postResponse = await _client.PostAsJsonAsync("/api/PhysicalResource", createDto);
            Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode); // Added assertion for creation success
            var createdResource = await postResponse.Content.ReadFromJsonAsync<PhysicalResourceDTO>();
            Assert.NotNull(createdResource); // Added null check

            // Try to change status without reason
            var patchResponse = await _client.PatchAsync($"/api/PhysicalResource/{createdResource!.Code}/status?newStatus=INACTIVE", new StringContent(""));
            Assert.Equal(HttpStatusCode.BadRequest, patchResponse.StatusCode);
        }

        [Fact]
        public async Task ChangeStatus_NonExistentResource_ShouldReturnNotFoundAsync() // Added Async to name
        {
            var response = await _client.PatchAsync("/api/PhysicalResource/RES9999999/status?newStatus=INACTIVE&reason=Test", new StringContent(""));

            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        }

        [Fact]
        public async Task GetStatusHistory_ShouldReturnHistoryAsync() // Added Async to name
        {
            // Create a resource
            var createDto = new NewPhysicalResourceDTO
            {
                Description = "Test Crane",
                Type = "CRANE",
                ContainersPerHour = 100,
                SetupTimeMinutes = 5
            };
            var postResponse = await _client.PostAsJsonAsync("/api/PhysicalResource", createDto);
            Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode); // Added assertion for creation success
            var createdResource = await postResponse.Content.ReadFromJsonAsync<PhysicalResourceDTO>();
            Assert.NotNull(createdResource); // Added null check

            // Change status
            await _client.PatchAsync($"/api/PhysicalResource/{createdResource!.Code}/status?newStatus=MAINTENANCE&reason=Maintenance", new StringContent(""));

            // Get history
            var historyResponse = await _client.GetAsync($"/api/PhysicalResource/{createdResource.Code}/history");
            Assert.Equal(HttpStatusCode.OK, historyResponse.StatusCode);
            var history = await historyResponse.Content.ReadFromJsonAsync<List<ResourceStatusHistoryDTO>>();
            Assert.NotNull(history);
            Assert.NotEmpty(history);
        }

        [Fact]
        public async Task Post_CraneWithInvalidCapacity_ShouldReturnBadRequestAsync() // Added Async to name
        {
            var dto = new NewPhysicalResourceDTO
            {
                Description = "Invalid Crane",
                Type = "CRANE",
                ContainersPerHour = null, // CRANE requires ContainersPerHour
                SetupTimeMinutes = 5
            };

            var response = await _client.PostAsJsonAsync("/api/PhysicalResource", dto);
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }

        [Fact]
        public async Task Post_TruckWithInvalidCapacity_ShouldReturnBadRequestAsync() // Added Async to name
        {
            var dto = new NewPhysicalResourceDTO
            {
                Description = "Invalid Truck",
                Type = "TRUCK",
                ContainersPerTrip = null, // TRUCK requires ContainersPerTrip
                AvgSpeedPerHour = 30.0,
                SetupTimeMinutes = 2
            };

            var response = await _client.PostAsJsonAsync("/api/PhysicalResource", dto);
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }

        [Fact]
        public async Task Post_TruckWithAssignedArea_ShouldReturnBadRequestAsync() // Added Async to name
        {
            var dto = new NewPhysicalResourceDTO
            {
                Description = "Truck with Area",
                Type = "TRUCK",
                ContainersPerTrip = 2,
                AvgSpeedPerHour = 30.0,
                SetupTimeMinutes = 2,
                AssignedArea = "Dock A" // Trucks cannot have assigned area
            };

            var response = await _client.PostAsJsonAsync("/api/PhysicalResource", dto);
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }
    }
}
*/