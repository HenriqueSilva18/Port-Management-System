using Application.DTO.VisitNotification;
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
using Domain.Model.Vessel;
using System;
using DataModel.Model.Vessel;
using Domain.Model.VisitNotification;
using Domain.Model.Shared;
using DataModel.Model.ShippingAgent;


namespace WebApi.IntegrationTests.Tests.VisitNotification
{
    public class NotificationApiIntegrationTests : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly HttpClient _client;
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;

        public NotificationApiIntegrationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
            _client = factory.CreateClient();

            // Create a scope to resolve services like the DbContext
            using (var scope = _factory.Services.CreateScope())
            {
                var scopedServices = scope.ServiceProvider;
                var db = scopedServices.GetRequiredService<PiraeusPortContext>();

                Console.WriteLine(">>> Running SeedData in NotificationApiIntegrationTests constructor...");

                // Seed VesselTypes for testing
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
                }

                // Seed VesselRecords (using valid IMO numbers with proper check digits)
                // IMO check digit calculation: Sum of (digit * weight) mod 10, where weight starts at 7 and decreases
                // Valid examples: IMO1234567 (check=7), IMO2345674 (check=4), IMO9876543 (check=3)
                var requiredVesselRecords = new List<VesselRecord>
                {
                    new VesselRecord("IMO1234567", "Test Vessel One", "Test Owner One", requiredVesselTypes[0]),
                    new VesselRecord("IMO2345674", "Test Vessel Two", "Test Owner Two", requiredVesselTypes[0]),
                    new VesselRecord("IMO9876543", "Test Vessel Three", "Test Owner Three", requiredVesselTypes[0])
                };

                foreach (var vesselRecord in requiredVesselRecords)
                {
                    if (!db.Set<VesselRecordDataModel>().Any(vr => vr.IMO == vesselRecord.GetIMO().Value))
                    {
                        Console.WriteLine($">>> Seeding VesselRecord from Test Constructor: {vesselRecord.GetIMO().Value}");
                        db.Set<VesselRecordDataModel>().Add(new VesselRecordDataModel(vesselRecord));
                        addedNewData = true;
                    }
                }

                // Seed Organizations and Representatives
                if (!db.Set<OrganizationDataModel>().Any(o => o.Identifier == "ORG1234567"))
                {
                    var address = new AddressDataModel
                    {
                        Id = Guid.NewGuid(),
                        Street = "Test Street",
                        City = "Porto",
                        PostalCode = "1234-567",
                        Country = "Portugal"
                    };
                    db.Set<AddressDataModel>().Add(address);

                    var org = new OrganizationDataModel
                    {
                        Identifier = "ORG1234567",
                        TaxNumber = "123456789",
                        LegalName = "Test Organization",
                        AlternativeName = "TestOrg",
                        Street = "Test Street",
                        PostalCode = "1234-567",
                        AddressId = address.Id,
                        Representatives = new List<RepresentativeDataModel>
                        {
                            new RepresentativeDataModel
                            {
                                CitizenId = "CIT1234567",
                                Name = "Test Representative",
                                Nationality = "USA",
                                Email = "test@test.com",
                                Phone = "+1234567890",
                                OrganizationId = "ORG1234567"
                            }
                        }
                    };
                    db.Set<OrganizationDataModel>().Add(org);
                    addedNewData = true;
                    Console.WriteLine(">>> Seeding Organization and Representative from Test Constructor");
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
                }
                else
                {
                    Console.WriteLine(">>> SeedData (Test Constructor): No new data needed.");
                }

                Console.WriteLine(">>> SeedData complete (Test Constructor).");
            }
        }

        // Full E2E Test: POST -> GET -> PATCH (Submit) -> PATCH (Approve)
        /*[Fact]
        public async Task Post_Get_Submit_Approve_E2E_Flow()
        {
            // First, create a dock for the approval test
            var createDockDto = new Application.DTO.Dock.DockInputDTO
            {
                Name = "Test Dock E2E",
                Location = "Test Location",
                Length = 150,
                Depth = 20,
                MaxDraft = 18,
                AllowedVesselTypeNames = new List<string> { "ContainerShip" }
            };

            var postDockResponse = await _client.PostAsJsonAsync("/api/Dock", createDockDto);
            Assert.Equal(HttpStatusCode.Created, postDockResponse.StatusCode);
            var createdDock = await postDockResponse.Content.ReadFromJsonAsync<Application.DTO.Dock.DockDTO>();
            Assert.NotNull(createdDock);

            // --- 1. POST (Create Notification) ---
            var createDto = new NotificationInputDTO
            {
                RepresentativeCitizenId = "CIT1234567",
                VesselIMO = "IMO1234567",
                CargoVolume = 1000,
                SpecialRequirements = "Handle with care",
                ExpectedArrival = DateTime.Now.AddDays(1),
                ExpectedDeparture = DateTime.Now.AddDays(7),
                CargoType = Domain.Model.CargoManifest.CargoType.CONSUMER_GOODS,
                CrewInfo = new CrewInformationInputDTO
                {
                    CaptainName = "Captain Smith",
                    NumCrewMembers = 10,
                    SafetyOfficers = new List<SafetyOfficerInputDTO>()
                },
                Manifests = new List<Application.DTO.CargoManifest.ManifestWithEntriesInputDTO>()
            };

            var postResponse = await _client.PostAsJsonAsync("/api/Notification", createDto);

            // Print response body if BadRequest for debugging
            if (postResponse.StatusCode == HttpStatusCode.BadRequest)
            {
                var errorContent = await postResponse.Content.ReadAsStringAsync();
                Console.WriteLine($"!!! POST BadRequest Response Body: {errorContent}");
            }

            // Expect Created status
            Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode);
            var createdNotification = await postResponse.Content.ReadFromJsonAsync<NotificationDTO>();
            Assert.NotNull(createdNotification);
            Assert.Equal("Captain Smith", createdNotification.CrewInfo.CaptainName);
            Assert.StartsWith("VNF", createdNotification.Id);
            Assert.Equal(NotificationStatus.IN_PROGRESS, createdNotification.Status);

            // --- 2. GET (Verify Creation) ---
            var getResponse = await _client.GetAsync($"/api/Notification/{createdNotification.Id}");

            Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
            var fetchedNotification = await getResponse.Content.ReadFromJsonAsync<NotificationDTO>();
            Assert.NotNull(fetchedNotification);
            Assert.Equal("IMO1234567", fetchedNotification.VesselIMO);
            Assert.Equal(Domain.Model.CargoManifest.CargoType.CONSUMER_GOODS, fetchedNotification.CargoType);

            // --- 3. PATCH (Submit) ---
            var submitResponse = await _client.PatchAsync($"/api/Notification/{createdNotification.Id}/submit", null);

            if (submitResponse.StatusCode == HttpStatusCode.BadRequest)
            {
                var errorContent = await submitResponse.Content.ReadAsStringAsync();
                Console.WriteLine($"!!! SUBMIT BadRequest Response Body: {errorContent}");
            }

            Assert.Equal(HttpStatusCode.OK, submitResponse.StatusCode);
            var submittedNotification = await submitResponse.Content.ReadFromJsonAsync<NotificationDTO>();
            Assert.NotNull(submittedNotification);
            Assert.Equal(NotificationStatus.SUBMITTED, submittedNotification.Status);

            // --- 4. PATCH (Approve) ---
            var approvalRequest = new { OfficerId = "CIT1234567", AssignedDockId = createdDock.Id };
            var approveResponse = await _client.PatchAsJsonAsync($"/api/Notification/{createdNotification.Id}/approve", approvalRequest);

            if (approveResponse.StatusCode == HttpStatusCode.BadRequest)
            {
                var errorContent = await approveResponse.Content.ReadAsStringAsync();
                Console.WriteLine($"!!! APPROVE BadRequest Response Body: {errorContent}");
            }

            Assert.Equal(HttpStatusCode.OK, approveResponse.StatusCode);
            var approvedNotification = await approveResponse.Content.ReadFromJsonAsync<NotificationDTO>();
            Assert.NotNull(approvedNotification);
            Assert.Equal(NotificationStatus.APPROVED, approvedNotification.Status);
        }*/

        // Test for POST with HAZMAT cargo and safety officers
        /*[Fact]
        public async Task PostNotification_WithHazmatCargoAndSafetyOfficers_ShouldCreateSuccessfully()
        {
            // Create dock first
            var createDockDto = new Application.DTO.Dock.DockInputDTO
            {
                Name = "Hazmat Dock",
                Location = "Test Location",
                Length = 150,
                Depth = 20,
                MaxDraft = 18,
                AllowedVesselTypeNames = new List<string> { "ContainerShip" }
            };

            var postDockResponse = await _client.PostAsJsonAsync("/api/Dock", createDockDto);
            var createdDock = await postDockResponse.Content.ReadFromJsonAsync<Application.DTO.Dock.DockDTO>();

            // Create notification with HAZMAT cargo and safety officers
            var createDto = new NotificationInputDTO
            {
                RepresentativeCitizenId = "CIT1234567",
                VesselIMO = "IMO2345674",
                CargoVolume = 500,
                SpecialRequirements = "HAZMAT - Handle with extreme care",
                ExpectedArrival = DateTime.Now.AddDays(2),
                ExpectedDeparture = DateTime.Now.AddDays(9),
                CargoType = Domain.Model.CargoManifest.CargoType.HAZMAT,
                CrewInfo = new CrewInformationInputDTO
                {
                    CaptainName = "Captain Doe",
                    NumCrewMembers = 15,
                    SafetyOfficers = new List<SafetyOfficerInputDTO>
                    {
                        new SafetyOfficerInputDTO
                        {
                            CitizenId = "SOF1234567",
                            Name = "John Safety Officer",
                            Nationality = "USA"
                        }
                    }
                },
                Manifests = new List<Application.DTO.CargoManifest.ManifestWithEntriesInputDTO>()
            };

            var postResponse = await _client.PostAsJsonAsync("/api/Notification", createDto);

            Assert.Equal(HttpStatusCode.Created, postResponse.StatusCode);
            var createdNotification = await postResponse.Content.ReadFromJsonAsync<NotificationDTO>();
            Assert.NotNull(createdNotification);
            Assert.Equal(Domain.Model.CargoManifest.CargoType.HAZMAT, createdNotification.CargoType);
            Assert.Single(createdNotification.CrewInfo.SafetyOfficers);
        }*/

        // Test for GET - Not Found
        [Fact]
        public async Task Get_NonExistentNotification_ShouldReturnNotFound()
        {
            var response = await _client.GetAsync("/api/Notification/VNF9999999");
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        }

        // Test for PATCH Submit with invalid status (already approved)
        /*[Fact]
        public async Task SubmitNotification_WithApprovedStatus_ShouldReturnBadRequest()
        {
            // Create dock
            var createDockDto = new Application.DTO.Dock.DockInputDTO
            {
                Name = "Rejection Test Dock",
                Location = "Test Location",
                Length = 150,
                Depth = 20,
                MaxDraft = 18,
                AllowedVesselTypeNames = new List<string> { "ContainerShip" }
            };

            var postDockResponse = await _client.PostAsJsonAsync("/api/Dock", createDockDto);
            var createdDock = await postDockResponse.Content.ReadFromJsonAsync<Application.DTO.Dock.DockDTO>();

            // Create notification
            var createDto = new NotificationInputDTO
            {
                RepresentativeCitizenId = "CIT1234567",
                VesselIMO = "IMO9876543",
                CargoVolume = 1000,
                SpecialRequirements = "",
                ExpectedArrival = DateTime.Now.AddDays(1),
                ExpectedDeparture = DateTime.Now.AddDays(7),
                CargoType = Domain.Model.CargoManifest.CargoType.CONSUMER_GOODS,
                CrewInfo = new CrewInformationInputDTO
                {
                    CaptainName = "Captain Test",
                    NumCrewMembers = 10,
                    SafetyOfficers = new List<SafetyOfficerInputDTO>()
                },
                Manifests = new List<Application.DTO.CargoManifest.ManifestWithEntriesInputDTO>()
            };

            var postResponse = await _client.PostAsJsonAsync("/api/Notification", createDto);
            var createdNotification = await postResponse.Content.ReadFromJsonAsync<NotificationDTO>();

            // Submit it
            var submitResponse = await _client.PatchAsync($"/api/Notification/{createdNotification.Id}/submit", null);
            Assert.Equal(HttpStatusCode.OK, submitResponse.StatusCode);

            // Approve it
            var approvalRequest = new { OfficerId = "CIT1234567", AssignedDockId = createdDock.Id };
            var approveResponse = await _client.PatchAsJsonAsync($"/api/Notification/{createdNotification.Id}/approve", approvalRequest);
            Assert.Equal(HttpStatusCode.OK, approveResponse.StatusCode);

            // Try to submit again (should fail because it's already approved)
            var submitAgainResponse = await _client.PatchAsync($"/api/Notification/{createdNotification.Id}/submit", null);
            Assert.Equal(HttpStatusCode.BadRequest, submitAgainResponse.StatusCode);
        }*/
    }
}
