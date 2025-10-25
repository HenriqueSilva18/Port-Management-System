using Domain.Model.Dock;
using Domain.Model.Shared;
using Domain.Model.Vessel;
using System;
using System.Collections.Generic;
using System.Linq;
using Moq;
using Xunit;

namespace Domain.Tests.Dock
{
    public class DockDomainTests
    {
        // Helper to create a valid IVesselType mock
        private IVesselType CreateMockVesselType(string name = "ContainerShip")
        {
            var mockType = new Mock<IVesselType>();
            mockType.Setup(m => m.GetName()).Returns(name);
            return mockType.Object;
        }

        // Test case for successful creation
        [Fact]
        public void Constructor_WithValidParameters_ShouldCreateInstance()
        {
            // Arrange
            var id = new Identifier("DCK1234567");
            var location = new Location("Porto");
            string name = "Main Dock";
            double length = 100.5;
            double depth = 15.2;
            double maxDraft = 14.1;
            var allowedVesselTypes = new List<IVesselType> { CreateMockVesselType() };

            // Act
            var dock = new Domain.Model.Dock.Dock(id, location, name, length, depth, maxDraft, allowedVesselTypes);

            // Assert
            Assert.NotNull(dock);
            Assert.Equal(id, dock.Id);
            Assert.Equal(location, dock.Location);
            Assert.Equal(name, dock.Name);
            Assert.Equal(length, dock.Length);
            Assert.Equal(allowedVesselTypes, dock.AllowedVesselTypes);
        }

        // Test case for business rule validation (ID format in VO)
        [Theory]
        [InlineData("")]
        [InlineData("   ")]
        [InlineData("DCK123456")]  // Invalid length
        public void Constructor_WithInvalidIdFormatValue_ShouldThrowArgumentException(string? invalidIdValue)
        {
            // Act & Assert
            // The Identifier VO validates the format (e.g., DCK1234567)
            Assert.Throws<ArgumentException>(() => new Identifier(invalidIdValue!)); // Use ! to suppress null warning here
        }

        // Test case for business rule validation (ID null in Dock constructor)
        [Fact]
        public void Constructor_WithNullId_ShouldThrowArgumentNullException()
        {
             // Arrange
            var location = new Location("Porto");
            var types = new List<IVesselType> { CreateMockVesselType() };

            // Act & Assert
            // Test null validation (in Dock constructor)
             var ex = Assert.Throws<ArgumentNullException>(() =>
                new Domain.Model.Dock.Dock(null!, location, "Valid Name", 100, 10, 10, types) // Use ! to pass null
            );
             Assert.Equal("id", ex.ParamName);
        }


        // Test case for business rule validation (ID prefix in Dock constructor)
        [Fact]
        public void Constructor_WithInvalidIdPrefix_ShouldThrowArgumentException()
        {
            // Arrange
            // "INV1234567" is a valid Identifier format, but an invalid prefix for Dock.
            var invalidPrefixId = new Identifier("INV1234567");
            var location = new Location("Porto");
            var types = new List<IVesselType> { CreateMockVesselType() };

            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
                new Domain.Model.Dock.Dock(invalidPrefixId, location, "Valid Name", 100, 10, 10, types)
            );

            Assert.Contains("Dock ID is invalid. It must start with the prefix 'DCK'.", ex.Message);
        }

        // Test case for business rule validation (Name)
        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")]
        [InlineData("This name is way too long, it should definitely be more than fifty characters to fail validation")]
        public void Constructor_WithInvalidName_ShouldThrowArgumentException(string invalidName)
        {
            // Arrange
            var id = new Identifier("DCK1234567");
            var location = new Location("Porto");
            var types = new List<IVesselType> { CreateMockVesselType() };

            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
                new Domain.Model.Dock.Dock(id, location, invalidName, 100, 10, 10, types)
            );
            Assert.Contains("Invalid arguments passed to the Dock constructor", ex.Message);
        }

        // Test case for business rule validation (Dimensions)
        [Theory]
        [InlineData(0, 10, 10)]
        [InlineData(100, -5, 10)]
        [InlineData(100, 10, 0)]
        public void Constructor_WithInvalidDimensions_ShouldThrowArgumentException(double length, double depth, double maxDraft)
        {
            // Arrange
            var id = new Identifier("DCK1234567");
            var location = new Location("Porto");
            var types = new List<IVesselType> { CreateMockVesselType() };

            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
                new Domain.Model.Dock.Dock(id, location, "Valid Name", length, depth, maxDraft, types)
            );
            Assert.Contains("Invalid arguments passed to the Dock constructor", ex.Message);
        }

        // Test case for business rule validation (VesselTypes - Empty)
        [Fact]
        public void Constructor_WithEmptyVesselTypes_ShouldThrowArgumentException()
        {
            // Arrange
            var id = new Identifier("DCK1234567");
            var location = new Location("Porto");
            var emptyTypes = new List<IVesselType>(); // Empty list

            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
                new Domain.Model.Dock.Dock(id, location, "Valid Name", 100, 10, 10, emptyTypes)
            );
            Assert.Contains("Invalid arguments passed to the Dock constructor", ex.Message);
        }

        // Test case for business rule validation (VesselTypes - Null)
        [Fact]
        public void Constructor_WithNullVesselTypes_ShouldThrowArgumentException()
        {
            // Arrange
            var id = new Identifier("DCK1234567");
            var location = new Location("Porto");

            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
                new Domain.Model.Dock.Dock(id, location, "Valid Name", 100, 10, 10, null!) // Null list (use ! for null warning)
            );
            Assert.Contains("Invalid arguments passed to the Dock constructor", ex.Message);
        }

        // Test case for RemoveVesselType (Business Rule: "one or more")
        [Fact]
        public void RemoveVesselType_WhenIsLastType_ShouldReturnFalse()
        {
            // Arrange
            var id = new Identifier("DCK1234567");
            var location = new Location("Porto");
            var onlyType = CreateMockVesselType();
            var types = new List<IVesselType> { onlyType };
            var dock = new Domain.Model.Dock.Dock(id, location, "Valid Name", 100, 10, 10, types);

            // Act
            // Try to remove the last type
            bool result = dock.RemoveVesselType(onlyType);

            // Assert
            Assert.False(result); // Removal should fail
            Assert.Single(dock.AllowedVesselTypes); // The list should still contain 1 item
            Assert.Equal(onlyType, dock.AllowedVesselTypes.First());
        }

        // Test case for RemoveVesselType (Happy Path)
        [Fact]
        public void RemoveVesselType_WhenMultipleTypesExist_ShouldReturnTrueAndRemove()
        {
            // Arrange
            var type1 = CreateMockVesselType("Type1");
            var type2 = CreateMockVesselType("Type2");
            var types = new List<IVesselType> { type1, type2 };
            var dock = new Domain.Model.Dock.Dock(new Identifier("DCK1234567"), new Location("Porto"), "Valid Name", 100, 10, 10, types);

            // Act
            bool result = dock.RemoveVesselType(type1);

            // Assert
            Assert.True(result); // Removal should succeed
            Assert.Single(dock.AllowedVesselTypes); // The list should now have 1 item
            Assert.Equal(type2, dock.AllowedVesselTypes.First());
        }
    }
}