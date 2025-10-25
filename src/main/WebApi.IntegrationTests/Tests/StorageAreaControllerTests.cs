using Xunit;
using System.Net;
using System.Net.Http.Json;
using System.Threading.Tasks;
using Application.DTO.StorageArea;
using Microsoft.AspNetCore.Mvc.Testing;
using FluentAssertions;

namespace WebApi.IntegrationTests.Tests
{
    public class StorageAreaControllerTests : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly HttpClient _client;

        public StorageAreaControllerTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _client = factory.CreateClient(); // cria servidor em memória
        }

        [Fact]
        public async Task Post_ShouldCreateNewStorageArea()
        {
            var dto = new StorageAreaDTO
            {
                Name = "Yard Test",
                Location = "Dockside",
                Type = "Yard",
                MaximumCapacityTEUs = 200,
                CurrentOccupancyTEUs = 50
            };

            var response = await _client.PostAsJsonAsync("/api/StorageArea", dto);
            response.StatusCode.Should().Be(HttpStatusCode.Created);

            var created = await response.Content.ReadFromJsonAsync<StorageAreaDTO>();
            created.Name.Should().Be("Yard Test");
            created.MaximumCapacityTEUs.Should().Be(200);
        }

        [Fact]
        public async Task Post_ShouldRejectInvalidOccupancy()
        {
            var dto = new StorageAreaDTO
            {
                Name = "Yard Fail",
                Location = "Zone Bad",
                Type = "Yard",
                MaximumCapacityTEUs = 100,
                CurrentOccupancyTEUs = 200 // inválido
            };

            var response = await _client.PostAsJsonAsync("/api/StorageArea", dto);
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        }

        [Fact]
        public async Task GetAll_ShouldReturnStorageAreas()
        {
            var response = await _client.GetAsync("/api/StorageArea");
            response.StatusCode.Should().Be(HttpStatusCode.OK);
        }
    }
}