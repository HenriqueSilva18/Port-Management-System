using System;
using System.Collections.Generic;
using System.Net;
using System.Net.Http;
using System.Net.Http.Json;
using System.Threading.Tasks;
using Xunit;
using Application.DTO.PrivacyPolicy;
using FluentAssertions;

namespace WebApi.IntegrationTests.Tests
{
    public class PrivacyPolicyControllerIntegrationTests : IClassFixture<IntegrationTestsWebApplicationFactory<Program>>
    {
        private readonly HttpClient _client;

        public PrivacyPolicyControllerIntegrationTests(IntegrationTestsWebApplicationFactory<Program> factory)
        {
            _client = factory.CreateClient();
        }

        [Fact]
        public async Task GetCurrentPolicy_ReturnsNotFound_WhenNoPolicyExists()
        {
            // Act
            var response = await _client.GetAsync("/api/privacypolicy/current");

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.NotFound);
        }

        /* 
           Note: testing 'CreatePolicy' requires Admin authentication which might be complex to mock 
           in this basic setup if Auth is fully enabled. 
           However, we can test that the endpoints exist and return 401 Unauthorized, 
           proving the controller is wired up.
        */

        [Fact]
        public async Task CreatePolicy_ReturnsUnauthorized_WhenNotAuthenticated()
        {
            // Arrange
            var dto = new CreatePolicyDTO 
            { 
                Version = "1.0",
                Title = "Test Policy",
                Content = "Content",
                EffectiveDate = DateTime.UtcNow
            };

            // Act
            var response = await _client.PostAsJsonAsync("/api/privacypolicy", dto);

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
        }

        [Fact]
        public async Task GetHistory_ReturnsOk_EvenIfEmpty()
        {
            // Act
            var response = await _client.GetAsync("/api/privacypolicy/history");

            // Assert
            response.StatusCode.Should().Be(HttpStatusCode.OK);
            var history = await response.Content.ReadFromJsonAsync<List<PrivacyPolicyDTO>>();
            history.Should().NotBeNull();
        }
    }
}
