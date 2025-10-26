using Application.DTO.Resource;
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

namespace WebApi.IntegrationTests.Resource
{
    [Collection("Sequential")]
    public class PhysicalResourceApiIntegrationTests : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly HttpClient _client;
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;

        public PhysicalResourceApiIntegrationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
            _client = factory.CreateClient();

            // Garantir que a base de dados de teste começa limpa
            using var scope = _factory.Services.CreateScope();
            var scopedServices = scope.ServiceProvider;
            var db = scopedServices.GetRequiredService<PiraeusPortContext>();

            Console.WriteLine(">>> Cleaning PhysicalResource table for Integration Tests...");
            try
            {
                var existing = db.Set<DataModel.Model.Resource.PhysicalResourceDataModel>().ToList();
                if (existing.Any())
                {
                    db.RemoveRange(existing);
                    db.SaveChanges();
                    Console.WriteLine($">>> Removed {existing.Count} existing physical resources.");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($">>> ERROR cleaning PhysicalResource table: {ex.Message}");
            }
        }

        // ===== TEST 1: E2E Flow (Create -> Search -> Update -> ChangeStatus) =====
        [Fact]
        public async Task Post_Search_Put_ChangeStatus_E2E_FlowAsync()
        {
            var createDto = new NewPhysicalResourceDTO
            {
                Description = "IntegrationTestCrane",
                Type = "CRANE",
                ContainersPerHour = 150,
                SetupTimeMinutes = 5,
                AssignedArea = "Dock A"
            };

            var postResponse = await _client.PostAsJsonAsync("/api/PhysicalResource", createDto);
            if (postResponse.StatusCode == HttpStatusCode.BadRequest)
                Console.WriteLine($"POST BAD REQUEST BODY: {await postResponse.Content.ReadAsStringAsync()}");

            Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode);
            var createdResource = await postResponse.Content.ReadFromJsonAsync<PhysicalResourceDTO>();
            Assert.NotNull(createdResource);
            Assert.StartsWith("RES", createdResource!.Code);
            Assert.Equal("CRANE", createdResource.Type);

            // GET (Search)
            var searchResponse = await _client.GetAsync($"/api/PhysicalResource?code={createdResource.Code}");
            Assert.Equal(HttpStatusCode.OK, searchResponse.StatusCode);
            var list = await searchResponse.Content.ReadFromJsonAsync<List<PhysicalResourceDTO>>();
            Assert.Single(list);

            // PUT (Update)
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
            if (putResponse.StatusCode == HttpStatusCode.BadRequest)
                Console.WriteLine($"PUT BAD REQUEST BODY: {await putResponse.Content.ReadAsStringAsync()}");

            Assert.Equal(HttpStatusCode.OK, putResponse.StatusCode);
            var updated = await putResponse.Content.ReadFromJsonAsync<PhysicalResourceDTO>();
            Assert.NotNull(updated);
            Assert.Equal("MAINTENANCE", updated!.Status);

            // PATCH (Change Status)
            var patchResponse = await _client.PatchAsync(
                $"/api/PhysicalResource/{createdResource.Code}/status?newStatus=INACTIVE&reason=Deactivated",
                new StringContent(""));
            Assert.Equal(HttpStatusCode.NoContent, patchResponse.StatusCode);
        }

        // ===== TEST 2: Duplicate Creation =====
        [Fact]
        public async Task Post_DuplicateResource_ShouldCreateDistinctResources()
        {
            var dto = new NewPhysicalResourceDTO
            {
                Description = "DuplicateCrane",
                Type = "CRANE",
                ContainersPerHour = 100,
                SetupTimeMinutes = 5,
                AssignedArea = "Dock B"
            };

            var r1 = await _client.PostAsJsonAsync("/api/PhysicalResource", dto);
            Assert.Equal(HttpStatusCode.Created, r1.StatusCode);
            var c1 = await r1.Content.ReadFromJsonAsync<PhysicalResourceDTO>();

            var r2 = await _client.PostAsJsonAsync("/api/PhysicalResource", dto);
            Assert.Equal(HttpStatusCode.Created, r2.StatusCode);
            var c2 = await r2.Content.ReadFromJsonAsync<PhysicalResourceDTO>();

            Assert.NotEqual(c1!.Code, c2!.Code);
        }

        // ===== TEST 3: Create Truck =====
        [Fact]
        public async Task Post_Truck_ShouldCreateSuccessfully()
        {
            var dto = new NewPhysicalResourceDTO
            {
                Description = "Yard Truck",
                Type = "TRUCK",
                ContainersPerTrip = 3,
                AvgSpeedPerHour = 25.5,
                SetupTimeMinutes = 2,
                AssignedArea = null
            };

            var response = await _client.PostAsJsonAsync("/api/PhysicalResource", dto);
            if (response.StatusCode == HttpStatusCode.BadRequest)
                Console.WriteLine($"POST BAD REQUEST BODY: {await response.Content.ReadAsStringAsync()}");

            Assert.Equal(HttpStatusCode.Created, response.StatusCode);
            var created = await response.Content.ReadFromJsonAsync<PhysicalResourceDTO>();
            Assert.NotNull(created);
            Assert.Equal("TRUCK", created!.Type);
            Assert.Equal(3, created.ContainersPerTrip);
        }

        // ===== TEST 4: Search Non-Existent =====
        [Fact]
        public async Task Search_NonExistentResource_ShouldReturnEmptyList()
        {
            var response = await _client.GetAsync("/api/PhysicalResource?code=RES9999999");
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);

            var list = await response.Content.ReadFromJsonAsync<List<PhysicalResourceDTO>>();
            Assert.Empty(list);
        }

        // ===== TEST 5: Change Status Without Reason =====
        [Fact]
        public async Task ChangeStatus_WithoutReason_ShouldReturnBadRequest()
        {
            var createDto = new NewPhysicalResourceDTO
            {
                Description = "Test Crane",
                Type = "CRANE",
                ContainersPerHour = 100,
                SetupTimeMinutes = 5,
                AssignedArea = "Dock D"
            };

            var post = await _client.PostAsJsonAsync("/api/PhysicalResource", createDto);
            Assert.Equal(HttpStatusCode.Created, post.StatusCode);
            var created = await post.Content.ReadFromJsonAsync<PhysicalResourceDTO>();

            var patch = await _client.PatchAsync(
                $"/api/PhysicalResource/{created!.Code}/status?newStatus=INACTIVE",
                new StringContent(""));
            Assert.Equal(HttpStatusCode.BadRequest, patch.StatusCode);
        }

        // ===== TEST 6: Change Status Nonexistent =====
        [Fact]
        public async Task ChangeStatus_NonExistent_ShouldReturnNotFound()
        {
            var response = await _client.PatchAsync(
                "/api/PhysicalResource/RES9999999/status?newStatus=INACTIVE&reason=Test",
                new StringContent(""));
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        }

        // ===== TEST 7: Get History =====
        [Fact]
        public async Task GetStatusHistory_ShouldReturnHistory()
        {
            var createDto = new NewPhysicalResourceDTO
            {
                Description = "History Crane",
                Type = "CRANE",
                ContainersPerHour = 100,
                SetupTimeMinutes = 5,
                AssignedArea = "Dock E"
            };

            var post = await _client.PostAsJsonAsync("/api/PhysicalResource", createDto);
            Assert.Equal(HttpStatusCode.Created, post.StatusCode);
            var created = await post.Content.ReadFromJsonAsync<PhysicalResourceDTO>();

            await _client.PatchAsync(
                $"/api/PhysicalResource/{created!.Code}/status?newStatus=MAINTENANCE&reason=Maintenance",
                new StringContent(""));

            var response = await _client.GetAsync($"/api/PhysicalResource/{created.Code}/history");
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);

            var history = await response.Content.ReadFromJsonAsync<List<ResourceStatusHistoryDTO>>();
            Assert.NotEmpty(history);
        }
    }
}
