/*using Domain.Model.StorageArea;
using Domain.Model.Shared; // Necessário para Identifier e Location
using System;
using Xunit;

namespace Domain.Tests.StorageArea
{
    public class StorageAreaDomainTests
    {
        // Teste para criação com sucesso
        [Fact]
        public void Constructor_WithValidParameters_ShouldCreateInstance()
        {
            // Arrange
            string id = "STO0000001"; // ID válido com 7 dígitos
            string location = "Warehouse A";
            string name = "Main Warehouse";
            var type = StorageAreaType.Warehouse;
            int capacity = 1000;

            // Act
            var storageArea = new Domain.Model.StorageArea.StorageArea(id, location, name, type, capacity);

            // Assert
            Assert.NotNull(storageArea);
            Assert.Equal(id, storageArea.Id.Value);
            Assert.Equal(name, storageArea.Name);
            Assert.Equal(location, storageArea.Location.Value);
            Assert.Equal(type, storageArea.Type);
            Assert.Equal(capacity, storageArea.MaximumCapacityTEUs);
            Assert.Equal(0, storageArea.CurrentOccupancyTEUs);
        }

        // Teste para regra de negócio (ID) - Este usa IDs inválidos para testar a falha
        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")]
        [InlineData("INV001")] // Prefixo inválido
        public void Constructor_WithInvalidIdValue_ShouldThrowArgumentException(string invalidId)
        {
            // Act & Assert
            // O ID que está aqui, como o "STO001" que falhou nos testes anteriores, deve ser inválido
            var ex = Assert.Throws<ArgumentException>(() =>
                // Usamos "STO0000001" (válido) na linha abaixo, exceto quando testamos um 'invalidId'
                new Domain.Model.StorageArea.StorageArea(invalidId, "Location", "Name", StorageAreaType.Yard, 100)
            );

            // Verifica a mensagem de erro específica
            Assert.Contains("StorageArea ID is invalid. Must start with 'STO' prefix.", ex.Message);
        }

        // Teste para regra de negócio (Name)
        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")]
        public void Constructor_WithInvalidName_ShouldThrowArgumentException(string invalidName)
        {
            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
                new Domain.Model.StorageArea.StorageArea("STO0000001", "Location", invalidName, StorageAreaType.Yard, 100)
            );
            Assert.Contains("Invalid arguments passed to StorageArea constructor", ex.Message);
        }

        // Teste para regra de negócio (Capacity)
        [Theory]
        [InlineData(0)]
        [InlineData(-100)]
        public void Constructor_WithInvalidCapacity_ShouldThrowArgumentException(int invalidCapacity)
        {
            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
                new Domain.Model.StorageArea.StorageArea("STO0000001", "Location", "Name", StorageAreaType.Yard, invalidCapacity)
            );
            Assert.Contains("Invalid arguments passed to StorageArea constructor", ex.Message);
        }

        // Teste para o método UpdateCapacity (Happy Path)
        [Fact]
        public void UpdateCapacity_WithValidCapacity_ShouldUpdateProperty()
        {
            // Arrange
            var storageArea = new Domain.Model.StorageArea.StorageArea("STO0000001", "Location", "Name", StorageAreaType.Yard, 100);
            int newCapacity = 200;

            // Act
            bool result = storageArea.UpdateCapacity(newCapacity);

            // Assert
            Assert.True(result);
            Assert.Equal(newCapacity, storageArea.MaximumCapacityTEUs);
        }

        // Teste para o método UpdateCapacity (Falha - Capacidade Inválida)
        [Theory]
        [InlineData(0)]
        [InlineData(-10)]
        public void UpdateCapacity_WithInvalidCapacity_ShouldReturnFalseAndNotUpdate(int invalidCapacity)
        {
            // Arrange
            int originalCapacity = 100;
            var storageArea = new Domain.Model.StorageArea.StorageArea("STO0000001", "Location", "Name", StorageAreaType.Yard, originalCapacity);

            // Act
            bool result = storageArea.UpdateCapacity(invalidCapacity);

            // Assert
            Assert.False(result);
            Assert.Equal(originalCapacity, storageArea.MaximumCapacityTEUs);
        }

        // Teste para o método UpdateCapacity (Falha - Ocupação Atual é Maior)
        [Fact]
        public void UpdateCapacity_WhenNewCapacityIsLessThanOccupancy_ShouldReturnFalseAndNotUpdate()
        {
            // Arrange
            int originalCapacity = 100;
            var storageArea = new Domain.Model.StorageArea.StorageArea("STO0000001", "Location", "Name", StorageAreaType.Yard, originalCapacity);
            storageArea.UpdateOccupancy(50); // Define a ocupação para 50

            // Act
            bool result = storageArea.UpdateCapacity(40);

            // Assert
            Assert.False(result);
            Assert.Equal(originalCapacity, storageArea.MaximumCapacityTEUs);
        }

        // Teste para o método UpdateOccupancy (Happy Path)
        [Fact]
        public void UpdateOccupancy_WithValidOccupancy_ShouldUpdateProperty()
        {
            // Arrange
            var storageArea = new Domain.Model.StorageArea.StorageArea("STO0000001", "Location", "Name", StorageAreaType.Yard, 100);
            
            // Act
            bool result = storageArea.UpdateOccupancy(75);

            // Assert
            Assert.True(result);
            Assert.Equal(75, storageArea.CurrentOccupancyTEUs);
        }

        // Teste para o método UpdateOccupancy (Falha - Excede Capacidade)
        [Fact]
        public void UpdateOccupancy_WhenOccupancyExceedsCapacity_ShouldReturnFalseAndNotUpdate()
        {
            // Arrange
            int capacity = 100;
            var storageArea = new Domain.Model.StorageArea.StorageArea("STO0000001", "Location", "Name", StorageAreaType.Yard, capacity);

            // Act
            bool result = storageArea.UpdateOccupancy(101);

            // Assert
            Assert.False(result);
            Assert.Equal(0, storageArea.CurrentOccupancyTEUs);
        }
    }
}*/