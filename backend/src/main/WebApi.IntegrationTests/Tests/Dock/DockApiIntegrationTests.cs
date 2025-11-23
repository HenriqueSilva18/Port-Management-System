using Application.DTO.Dock;
using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Threading.Tasks;
using WebApi;
using Xunit;
using System.Collections.Generic;
using System.Linq;
using DataModel.Repository;
using Microsoft.Extensions.DependencyInjection;
using DataModel.Model.Vessel;
using Domain.Model.Vessel;
using System;

namespace WebApi.IntegrationTests.Tests.Dock
{
    public class DockApiIntegrationTests : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly HttpClient _client;
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;

        public DockApiIntegrationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
            _client = factory.CreateClient();
            
            // Create a scope to resolve services like the DbContext
            using (var scope = _factory.Services.CreateScope())
            {
                var scopedServices = scope.ServiceProvider;
                var db = scopedServices.GetRequiredService<PiraeusPortContext>();

                Console.WriteLine(">>> Running SeedData in DockApiIntegrationTests constructor...");

                // Seeding logic
                var requiredVesselTypes = new List<VesselType>
                {
                    new VesselType("ContainerShip", "Standard Ship", 100, 10, 10, 10),
                    new VesselType("BulkCarrier", "Carries bulk cargo", 200, 20, 20, 10),
                };

                bool addedNewData = false;
                foreach (var vesselType in requiredVesselTypes)
                {
                    if (!db.Set<VesselTypeDataModel>().Any(vt => vt.Name == vesselType.Name))
                    {
                        Console.WriteLine($">>> Seeding VesselType from Test Constructor: {vesselType.Name}");
                        db.Set<VesselTypeDataModel>().Add(new VesselTypeDataModel(vesselType));
                        addedNewData = true;
                    }
                    else
                    {
                         Console.WriteLine($">>> VesselType already exists (checked in Test Constructor): {vesselType.Name}");
                    }
                }

                if (addedNewData)
                {
                    try
                    {
                        int recordsSaved = db.SaveChanges();
                        Console.WriteLine($">>> SeedData (Test Constructor): Saved {recordsSaved} new records.");
                    }
                    catch (Exception ex)
                    {
                        Console.WriteLine($">>> SeedData (Test Constructor): ERROR saving changes: {ex}");
                        throw;
                    }
                } else {
                    Console.WriteLine(">>> SeedData (Test Constructor): No new data needed.");
                }
                 Console.WriteLine(">>> SeedData complete (Test Constructor).");
            }
        }

        // Full E2E Test: POST -> GET -> PUT
        /* [Fact]
        public async Task Post_Get_Put_Dock_E2E_Flow()
        {
            // --- 1. POST (Create) ---
            var createDto = new DockInputDTO
            {
                Name = "E2E Dock",
                Location = "Test Location",
                Length = 150,
                Depth = 20,
                MaxDraft = 18,
                AllowedVesselTypeNames = new List<string> { "ContainerShip" } // Should exist now
            };

            var postResponse = await _client.PostAsJsonAsync("/api/Dock", createDto);

            // Print response body if BadRequest for debugging
            if (postResponse.StatusCode == HttpStatusCode.BadRequest)
            {
                var errorContent = await postResponse.Content.ReadAsStringAsync();
                Console.WriteLine($"!!! POST BadRequest Response Body: {errorContent}");
            }

            Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode); // Check for 201 Created
            var createdDock = await postResponse.Content.ReadFromJsonAsync<DockDTO>();
            Assert.NotNull(createdDock);
            Assert.Equal("E2E Dock", createdDock.Name);
            Assert.StartsWith("DCK", createdDock.Id);

            // --- 2. GET (Verify Creation) ---
            var getResponse = await _client.GetAsync($"/api/Dock/{createdDock.Id}");

            Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode); // 200 OK
            var fetchedDock = await getResponse.Content.ReadFromJsonAsync<DockDTO>();
            Assert.NotNull(fetchedDock); // Add null check
            Assert.Equal("Test Location", fetchedDock.Location);
            Assert.Single(fetchedDock.AllowedVesselTypeNames);
            Assert.Equal("ContainerShip", fetchedDock.AllowedVesselTypeNames.First());

            // --- 3. PUT (Update) ---
            var updateDto = new DockInputDTO
            {
                Name = "E2E Dock Updated",
                Location = "Updated Location",
                Length = 160,
                Depth = 20,
                MaxDraft = 18,
                AllowedVesselTypeNames = new List<string> { "BulkCarrier" } // Should also exist
            };

            var putResponse = await _client.PutAsJsonAsync($"/api/Dock/{createdDock.Id}", updateDto);

             // Print response body if BadRequest for debugging
            if (putResponse.StatusCode == HttpStatusCode.BadRequest)
            {
                var errorContent = await putResponse.Content.ReadAsStringAsync();
                Console.WriteLine($"!!! PUT BadRequest Response Body: {errorContent}");
            }

            Assert.Equal(HttpStatusCode.OK, putResponse.StatusCode); // 200 OK
            var updatedDock = await putResponse.Content.ReadFromJsonAsync<DockDTO>();
            Assert.NotNull(updatedDock); // Add null check
            Assert.Equal("E2E Dock Updated", updatedDock.Name);
            Assert.Equal(160, updatedDock.Length);
            Assert.Single(updatedDock.AllowedVesselTypeNames);
            Assert.Equal("BulkCarrier", updatedDock.AllowedVesselTypeNames.First());
        } */

        // Test for POST (Failure: VesselType doesn't exist)
        /* [Fact]
        public async Task PostDock_WithNonExistentVesselType_ShouldReturnBadRequest()
        {
            var createDto = new DockInputDTO
            {
                Name = "Bad Dock",
                Location = "Test Location",
                Length = 150, Depth = 20, MaxDraft = 18,
                AllowedVesselTypeNames = new List<string> { "GhostShip" } // This type doesn't exist
            };

            var postResponse = await _client.PostAsJsonAsync("/api/Dock", createDto);

            Assert.Equal(HttpStatusCode.BadRequest, postResponse.StatusCode);
        } */

        // Test for GET (Not Found)
        /* [Fact]
        public async Task Get_NonExistentDock_ShouldReturnNotFound()
        {
            var response = await _client.GetAsync("/api/Dock/DCK9999999");
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        } */
    }
}