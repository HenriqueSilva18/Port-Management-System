/*using Application.DTO.Resource;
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
    public class PhysicalResourceApiIntegrationTests : 
        IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly HttpClient _client;
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;

        public PhysicalResourceApiIntegrationTests(
            IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
            _client = factory.CreateClient();

            using var scope = _factory.Services.CreateScope();
            var scoped = scope.ServiceProvider;
            var db = scoped.GetRequiredService<PiraeusPortContext>();

            var all = db.PhysicalResources.ToList();
            if (all.Any())
            {
                db.PhysicalResources.RemoveRange(all);
                db.SaveChanges();
            }

            var staff = db.PhysicalResourceRequiredStaff.ToList();
            if (staff.Any())
            {
                db.PhysicalResourceRequiredStaff.RemoveRange(staff);
                db.SaveChanges();
            }

            var win = db.PhysicalResourceOperationalWindows.ToList();
            if (win.Any())
            {
                db.PhysicalResourceOperationalWindows.RemoveRange(win);
                db.SaveChanges();
            }
        }

        private static Dictionary<string, int> DefaultStaff()
            => new() { { "QUA0000001", 1 } };

        private static List<OperationalWindowDTO> DefaultWindows()
            => new()
            {
                new OperationalWindowDTO
                {
                    Day = "Monday",
                    StartTime = "08:00",
                    EndTime = "18:00"
                }
            };

        // ============================================================
        // TEST 1: FULL E2E FLOW
        // ============================================================
        [Fact]
        public async Task Post_Search_Put_ChangeStatus_E2E_Flow()
        {
            var createDto = new NewPhysicalResourceDTO
            {
                Description = "IntegrationTestSTS",
                Type = "STS_CRANE",
                ContainersPerHour = 150,
                SetupTimeMinutes = 5,
                AssignedArea = "Dock A",
                RequiredStaff = DefaultStaff(),
                OperationalWindows = DefaultWindows()
            };

            var post = await _client.PostAsJsonAsync("/api/PhysicalResource", createDto);

            if (post.StatusCode != HttpStatusCode.Created)
            {
                Console.WriteLine("POST BODY:");
                Console.WriteLine(await post.Content.ReadAsStringAsync());
            }

            Assert.Equal(HttpStatusCode.Created, post.StatusCode);
            var created = await post.Content.ReadFromJsonAsync<PhysicalResourceDTO>();
            Assert.NotNull(created);
            Assert.Equal("STS_CRANE", created!.Type);

            // SEARCH
            var search = await _client.GetAsync($"/api/PhysicalResource?code={created.Code}");
            Assert.Equal(HttpStatusCode.OK, search.StatusCode);
            var list = await search.Content.ReadFromJsonAsync<List<PhysicalResourceDTO>>();
            Assert.Single(list);

            // UPDATE
            var updateDto = new UpdatePhysicalResourceDTO
            {
                Description = "UpdatedSTS",
                Status = "MAINTENANCE",
                SetupTimeMinutes = 10,
                AssignedArea = "Dock B",
                ContainersPerHour = 200,
                StatusChangeReason = "Maintenance required",
                RequiredStaff = DefaultStaff(),
                OperationalWindows = DefaultWindows()
            };

            var put = await _client.PutAsJsonAsync(
                $"/api/PhysicalResource/{created.Code}", updateDto);

            
            
            Assert.Equal(HttpStatusCode.OK, put.StatusCode);

            // PATCH STATUS CHANGE
            var patch = await _client.PatchAsync(
                $"/api/PhysicalResource/{created.Code}/status?newStatus=INACTIVE&reason=Fix",
                new StringContent(""));

            Assert.Equal(HttpStatusCode.NoContent, patch.StatusCode);
        }

        // ============================================================
        // TEST 2: DUPLICATE CREATION — MUST GENERATE DISTINCT IDs
        // ============================================================
        [Fact]
        public async Task Post_Duplicate_ShouldCreate_DifferentCodes()
        {
            var dto = new NewPhysicalResourceDTO
            {
                Description = "STS1",
                Type = "STS_CRANE",
                ContainersPerHour = 100,
                SetupTimeMinutes = 5,
                AssignedArea = "Dock A",
                RequiredStaff = DefaultStaff(),
                OperationalWindows = DefaultWindows()
            };

            var r1 = await _client.PostAsJsonAsync("/api/PhysicalResource", dto);
            var r2 = await _client.PostAsJsonAsync("/api/PhysicalResource", dto);

            Assert.Equal(HttpStatusCode.Created, r1.StatusCode);
            Assert.Equal(HttpStatusCode.Created, r2.StatusCode);

            if (r1.StatusCode != HttpStatusCode.Created)
            {
                Console.WriteLine("POST BODY:");
                Console.WriteLine(await r1.Content.ReadAsStringAsync());
            }
            
            var c1 = await r1.Content.ReadFromJsonAsync<PhysicalResourceDTO>();
            var c2 = await r2.Content.ReadFromJsonAsync<PhysicalResourceDTO>();

            Assert.NotEqual(c1!.Code, c2!.Code);
        }

        // ============================================================
        // TEST 3: CREATE TRUCK
        // ============================================================
        [Fact]
        public async Task Post_Truck_ShouldCreate()
        {
            var dto = new NewPhysicalResourceDTO
            {
                Description = "Yard Truck",
                Type = "TRUCK",
                ContainersPerTrip = 3,
                AvgSpeedPerHour = 25.5,
                SetupTimeMinutes = 2,
                AssignedArea = null,
                RequiredStaff = DefaultStaff(),
                OperationalWindows = DefaultWindows()
            };

            var response = await _client.PostAsJsonAsync("/api/PhysicalResource", dto);

            Assert.Equal(HttpStatusCode.Created, response.StatusCode);
            var created = await response.Content.ReadFromJsonAsync<PhysicalResourceDTO>();
            Assert.Equal("TRUCK", created!.Type);
        }

        // ============================================================
        // TEST 4: SEARCH NON-EXISTENT
        // ============================================================
        [Fact]
        public async Task Search_NonExistent_ShouldReturnEmpty()
        {
            var response = await _client.GetAsync("/api/PhysicalResource?code=RES9999999");
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);

            var list = await response.Content.ReadFromJsonAsync<List<PhysicalResourceDTO>>();
            Assert.Empty(list);
        }

        // ============================================================
        // TEST 5: CHANGE STATUS WITHOUT REASON
        // ============================================================
        [Fact]
        public async Task ChangeStatus_WithoutReason_ShouldReturnBadRequest()
        {
            var dto = new NewPhysicalResourceDTO
            {
                Description = "Test Crane",
                Type = "STS_CRANE",
                ContainersPerHour = 100,
                SetupTimeMinutes = 5,
                AssignedArea = "Dock Z",
                RequiredStaff = DefaultStaff(),
                OperationalWindows = DefaultWindows()
            };

            var post = await _client.PostAsJsonAsync("/api/PhysicalResource", dto);

            var created = await post.Content.ReadFromJsonAsync<PhysicalResourceDTO>();

            var patch = await _client.PatchAsync(
                $"/api/PhysicalResource/{created!.Code}/status?newStatus=INACTIVE",
                new StringContent(""));

            Assert.Equal(HttpStatusCode.BadRequest, patch.StatusCode);
        }

        // ============================================================
        // TEST 6: CHANGE STATUS NONEXISTENT
        // ============================================================
        [Fact]
        public async Task ChangeStatus_NonExistent_ShouldReturnNotFound()
        {
            var response = await _client.PatchAsync(
                "/api/PhysicalResource/RES9999999/status?newStatus=INACTIVE&reason=Test",
                new StringContent(""));

            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        }

        // ============================================================
        // TEST 7: GET HISTORY
        // ============================================================
        [Fact]
        public async Task GetHistory_ShouldReturnHistory()
        {
            var dto = new NewPhysicalResourceDTO
            {
                Description = "History Crane",
                Type = "STS_CRANE",
                ContainersPerHour = 100,
                SetupTimeMinutes = 5,
                AssignedArea = "Dock E",
                RequiredStaff = DefaultStaff(),
                OperationalWindows = DefaultWindows()
            };

            var post = await _client.PostAsJsonAsync("/api/PhysicalResource", dto);
            var created = await post.Content.ReadFromJsonAsync<PhysicalResourceDTO>();

            await _client.PatchAsync(
                $"/api/PhysicalResource/{created!.Code}/status?newStatus=MAINTENANCE&reason=Testing",
                new StringContent(""));

            var response = await _client.GetAsync($"/api/PhysicalResource/{created.Code}/history");
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);

            var history = await response.Content.ReadFromJsonAsync<List<ResourceStatusHistoryDTO>>();
            Assert.NotEmpty(history);
        }
    }
}
*/