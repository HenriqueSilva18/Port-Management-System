// Ficheiro: OrganizationDomainTests.cs

using Domain.Model.ShippingAgent;
using Domain.Model.Shared;
using System;
using System.Collections.Generic;
using System.Linq;
using Xunit;

namespace Domain.Tests.ShippingAgent
{
    public class OrganizationDomainTests
    {
        // --- Helpers para Reps ---
        private static Representative MakeRepresentative(string citizenId, string name)
        {
            // Nota: O construtor do Representative também fará validações.
            return new Representative(
                name,
                citizenId,
                "PT",
                "a@a.pt",
                "+351910000000"
            );
        }

        private static Address MakeAddress()
        {
            return new Address("Rua Teste", "Porto", "4000-000", "PT");
        }

        // --- Testes de Criação (Construtor) ---

        [Fact]
        public void Constructor_WithValidParameters_ShouldCreateInstance()
        {
            // Arrange
            var reps = new List<Representative> { MakeRepresentative("CIT001", "Rep A") };
            var address = MakeAddress();

            // Act
            var org = new Organization("ORG1234567", "Legal Name Org", "Alt Name", "999999990", address, reps);

            // Assert
            Assert.NotNull(org);
            Assert.Equal("ORG1234567", org.Id.Value);
            Assert.Single(org.GetRepresentatives());
        }

        [Theory]
        [InlineData("BADID", "Legal Name", "Alt Name", "999999990", "Organization ID must start with 'ORG'.")] // ID inválido (regra ORG)
        [InlineData("ORG1234567", " ", "Alt Name", "999999990", "Invalid Organization name(s).")] // LegalName vazio
        public void Constructor_WithInvalidParameters_ShouldThrowArgumentException(string id, string legalName, string altName, string taxNumber, string expectedMessagePart)
        {
            // Arrange
            var reps = new List<Representative> { MakeRepresentative("CIT001", "Rep A") };
            var address = MakeAddress();

            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
                new Organization(id, legalName, altName, taxNumber, address, reps)
            );
            Assert.Contains(expectedMessagePart, ex.Message);
        }

        [Fact]
        public void Constructor_WithNoRepresentatives_ShouldThrowArgumentException()
        {
            // Arrange
            var reps = new List<Representative>();
            var address = MakeAddress();

            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
                new Organization("ORG1234567", "Legal Name", "Alt Name", "999999990", address, reps)
            );
            Assert.Contains("Organization must have at least one representative.", ex.Message);
        }

        // --- Testes de Métodos de Coleção (Representatives) ---

        [Fact]
        public void AddRepresentative_WithNewRepresentative_ShouldReturnTrue()
        {
            // Arrange
            var org = new Organization("ORG1234567", "Name", "Alt", "999999990", MakeAddress(), new List<Representative> { MakeRepresentative("CIT001", "Rep A") });
            var newRep = MakeRepresentative("CIT002", "Rep B");

            // Act
            bool result = org.AddRepresentative(newRep);

            // Assert
            Assert.True(result);
            Assert.Equal(2, org.GetRepresentatives().Count());
            Assert.Contains(org.GetRepresentatives(), r => r.CitizenId.Value == "CIT002");
        }

        [Fact]
        public void AddRepresentative_WithExistingRepresentative_ShouldReturnFalse()
        {
            // Arrange
            var existingRep = MakeRepresentative("CIT001", "Rep A");
            var org = new Organization("ORG1234567", "Name", "Alt", "999999990", MakeAddress(), new List<Representative> { existingRep });

            // Tentar adicionar o mesmo rep (mesmo CitizenId)
            var duplicateRep = MakeRepresentative("CIT001", "Rep A Duplicado");

            // Act
            bool result = org.AddRepresentative(duplicateRep);

            // Assert
            Assert.False(result); // Falha ao adicionar, pois já existe
            Assert.Single(org.GetRepresentatives()); // A lista permanece com 1
        }

        [Fact]
        public void RemoveRepresentative_ExistingRepresentative_ShouldReturnTrue()
        {
            // Arrange
            var repToRemove = MakeRepresentative("CIT001", "Rep A");
            var repToKeep = MakeRepresentative("CIT002", "Rep B");
            var org = new Organization("ORG1234567", "Name", "Alt", "999999990", MakeAddress(),
                new List<Representative> { repToRemove, repToKeep });

            // Act
            bool result = org.RemoveRepresentative(new CitizenId("CIT001"));

            // Assert
            Assert.True(result);
            Assert.Single(org.GetRepresentatives());
            Assert.DoesNotContain(org.GetRepresentatives(), r => r.CitizenId.Value == "CIT001");
        }

        [Fact]
        public void RemoveRepresentative_LastRepresentative_ShouldReturnFalse()
        {
            // Arrange
            var repToRemove = MakeRepresentative("CIT001", "Rep A");
            var org = new Organization("ORG1234567", "Name", "Alt", "999999990", MakeAddress(), new List<Representative> { repToRemove });

            // Act
            // Tentar remover o último (a regra de negócio proíbe)
            bool result = org.RemoveRepresentative(new CitizenId("CIT001"));

            // Assert
            Assert.False(result);
            Assert.Single(org.GetRepresentatives()); // Continua com 1
        }

        // --- Testes de Atualização de Propriedades ---

        [Fact]
        public void UpdateNames_WithValidNames_ShouldReturnTrueAndUpdate()
        {
            // Arrange
            var org = new Organization("ORG1234567", "Old Legal Name", "Old Alt Name", "999999990", MakeAddress(), new List<Representative> { MakeRepresentative("CIT001", "Rep A") });

            // Act
            bool result = org.UpdateNames("New Legal Name", "New Alt Name");

            // Assert
            Assert.True(result);
            Assert.Equal("New Legal Name", org.LegalName);
            Assert.Equal("New Alt Name", org.AlternativeName);
        }

        [Fact]
        public void UpdateNames_WithInvalidLegalName_ShouldReturnFalseAndNotUpdate()
        {
            // Arrange
            var org = new Organization("ORG1234567", "Old Legal Name", "Old Alt Name", "999999990", MakeAddress(), new List<Representative> { MakeRepresentative("CIT001", "Rep A") });

            // Act
            bool result = org.UpdateNames(" ", "Valid Alt Name");

            // Assert
            Assert.False(result);
            Assert.Equal("Old Legal Name", org.LegalName); // Não deve mudar
        }

        [Fact]
        public void UpdateAddress_WithNewAddress_ShouldReturnTrueAndUpdate()
        {
            // Arrange
            var oldAddress = new Address("Old St", "Old City", "1000-000", "PT");
            var org = new Organization("ORG1234567", "Name", "Alt", "999999990", oldAddress, new List<Representative> { MakeRepresentative("CIT001", "Rep A") });
            var newAddress = new Address("New St", "New City", "2000-000", "ES");

            // Act
            bool result = org.UpdateAddress(newAddress);

            // Assert
            Assert.True(result);
            Assert.Equal("New St", org.Address.Street);
            Assert.Equal("ES", org.Address.Country);
        }
    }
}
