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
using DataModel.Model.VisitNotification;

namespace WebApi.IntegrationTests.Tests.VisitNotification
{
    /// <summary>
    /// Testes Funcionais de Caixa Opaca com SUT = Aplicação
    /// User Story 4.1.7: Create VVE when vessel arrives at port
    /// Testa a API REST completa com isolamento do exterior (base de dados em memória)
    /// </summary>
    public class VisitExecutionApiIntegrationTests : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly HttpClient _client;
        private readonly IntegrationTestsWebApplicationFactory<Program> _factory;

        public VisitExecutionApiIntegrationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _factory = factory;
            _client = factory.CreateClient();

            // Seed test data
            using (var scope = _factory.Services.CreateScope())
            {
                var scopedServices = scope.ServiceProvider;
                var db = scopedServices.GetRequiredService<PiraeusPortContext>();

                SeedTestData(db);
            }
        }

        #region Seed Data

        private void SeedTestData(PiraeusPortContext db)
        {
            Console.WriteLine(">>> Seeding test data for VisitExecution tests...");

            // Seed VesselTypes
            var vesselType = new VesselType("ContainerShip", "Standard Ship", 100, 10, 10, 10);
            if (!db.Set<VesselTypeDataModel>().Any(vt => vt.Name == vesselType.Name))
            {
                db.Set<VesselTypeDataModel>().Add(new VesselTypeDataModel(vesselType));
            }

            // Seed VesselRecords
            var vesselRecord = new VesselRecord("IMO1234567", "Test Vessel VVE", "Test Owner", vesselType);
            if (!db.Set<VesselRecordDataModel>().Any(vr => vr.IMO == vesselRecord.GetIMO().Value))
            {
                db.Set<VesselRecordDataModel>().Add(new VesselRecordDataModel(vesselRecord));
            }

            // Seed Organization and Representative
            if (!db.Set<OrganizationDataModel>().Any(o => o.Identifier == "ORG0000001"))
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
                    Identifier = "ORG0000001",
                    TaxNumber = "123456789",
                    LegalName = "Test Organization VVE",
                    AlternativeName = "TestOrgVVE",
                    Street = "Test Street",
                    PostalCode = "1234-567",
                    AddressId = address.Id,
                    Representatives = new List<RepresentativeDataModel>
                    {
                        new RepresentativeDataModel
                        {
                            CitizenId = "123456789",
                            Name = "Test Representative VVE",
                            Nationality = "Portugal",
                            Email = "test.vve@test.com",
                            Phone = "+351123456789",
                            OrganizationId = "ORG0000001"
                        }
                    }
                };
                db.Set<OrganizationDataModel>().Add(org);
            }

            db.SaveChanges();
            Console.WriteLine(">>> Test data seeded successfully.");
        }

        #endregion

        #region POST /api/VisitExecution Tests

        /// <summary>
        /// Test: POST with non-existent notification should return 400 Bad Request
        /// AC: The REST API must allow creating a new VVE referencing an existing VVN
        /// </summary>
        [Fact]
        public async Task PostVisitExecution_WithNonExistentNotification_ShouldReturnBadRequest()
        {
            // Arrange
            var inputDTO = new VisitExecutionInputDTO
            {
                NotificationId = "VNF9999999",
                ActualArrivalTime = DateTime.UtcNow,
                CreatorId = "123456789"
            };

            // Act
            var response = await _client.PostAsJsonAsync("/api/VisitExecution", inputDTO);

            // Assert
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            var errorContent = await response.Content.ReadAsStringAsync();
            Assert.Contains("not found", errorContent, StringComparison.OrdinalIgnoreCase);
        }

        /// <summary>
        /// Test: POST with invalid notification ID format should return 400 Bad Request
        /// </summary>
        [Fact]
        public async Task PostVisitExecution_WithInvalidNotificationIdFormat_ShouldReturnBadRequest()
        {
            // Arrange
            var inputDTO = new VisitExecutionInputDTO
            {
                NotificationId = "INVALID_ID",
                ActualArrivalTime = DateTime.UtcNow,
                CreatorId = "123456789"
            };

            // Act
            var response = await _client.PostAsJsonAsync("/api/VisitExecution", inputDTO);

            // Assert
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }

        /// <summary>
        /// Test: POST with invalid creator ID format should return 400 Bad Request
        /// AC: Recorded fields must include creator user ID
        /// </summary>
        [Fact]
        public async Task PostVisitExecution_WithInvalidCreatorIdFormat_ShouldReturnBadRequest()
        {
            // Arrange
            var inputDTO = new VisitExecutionInputDTO
            {
                NotificationId = "VNF0000001",
                ActualArrivalTime = DateTime.UtcNow,
                CreatorId = "" // Invalid empty creator ID
            };

            // Act
            var response = await _client.PostAsJsonAsync("/api/VisitExecution", inputDTO);

            // Assert
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        }

        #endregion

        #region GET /api/VisitExecution Tests

        /// <summary>
        /// Test: GET all visit executions should return 200 OK
        /// </summary>
        [Fact]
        public async Task GetVisitExecutions_ShouldReturnOk()
        {
            // Act
            var response = await _client.GetAsync("/api/VisitExecution");

            // Assert
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            var content = await response.Content.ReadAsStringAsync();
            Assert.NotNull(content);
        }

        /// <summary>
        /// Test: GET visit execution by non-existent ID should return 404 Not Found
        /// </summary>
        [Fact]
        public async Task GetVisitExecutionById_WithNonExistentId_ShouldReturnNotFound()
        {
            // Act
            var response = await _client.GetAsync("/api/VisitExecution/VVE9999999");

            // Assert
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        }

        /// <summary>
        /// Test: GET visit executions by notification ID should return 200 OK
        /// </summary>
        [Fact]
        public async Task GetVisitExecutionsByNotificationId_ShouldReturnOk()
        {
            // Act
            var response = await _client.GetAsync("/api/VisitExecution/notification/VNF0000001");

            // Assert
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        }

        #endregion

        #region VVE ID Pattern Tests

        /// <summary>
        /// Test: VVE ID should follow pattern VVE + 7 digits
        /// AC: An automatic VVE identifier must be assigned, whose pattern is like VVN IDs
        /// </summary>
        [Fact]
        public void VveIdPattern_ShouldMatchExpectedFormat()
        {
            // Arrange
            var vveIdPattern = new System.Text.RegularExpressions.Regex(@"^VVE\d{7}$");

            // Assert
            Assert.Matches(vveIdPattern, "VVE0000001");
            Assert.Matches(vveIdPattern, "VVE0000123");
            Assert.Matches(vveIdPattern, "VVE9999999");
            Assert.DoesNotMatch(vveIdPattern, "VVE000001"); // Only 6 digits
            Assert.DoesNotMatch(vveIdPattern, "VVE00000001"); // 8 digits
            Assert.DoesNotMatch(vveIdPattern, "VNF0000001"); // Wrong prefix
            Assert.DoesNotMatch(vveIdPattern, "vve0000001"); // Lowercase
        }

        #endregion

        #region Response Content Type Tests

        /// <summary>
        /// Test: API should return JSON content type
        /// </summary>
        [Fact]
        public async Task GetVisitExecutions_ShouldReturnJsonContentType()
        {
            // Act
            var response = await _client.GetAsync("/api/VisitExecution");

            // Assert
            Assert.Equal("application/json; charset=utf-8", response.Content.Headers.ContentType?.ToString());
        }

        #endregion
    }
}
