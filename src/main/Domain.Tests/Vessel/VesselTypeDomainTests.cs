using Domain.Model.Vessel;
using System;
using Xunit;

namespace Domain.Tests.Vessel
{
    public class VesselTypeDomainTests
    {
        // Test case for successful creation
        [Fact]
        public void Constructor_WithValidParameters_ShouldCreateInstance()
        {
            string name = "Container Ship";
            string description = "Standard container vessel";
            int capacity = 5000;
            int maxRows = 20;
            int maxBays = 15;
            int maxTier = 10;

            // Act
            // We call the constructor which contains the business logic
            var vesselType = new VesselType(name, description, capacity, maxRows, maxBays, maxTier);

            // Assert
            // Verify that the object was created and properties are set
            Assert.NotNull(vesselType);
            Assert.Equal(name, vesselType.Name);
            Assert.Equal(description, vesselType.Description);
            Assert.Equal(capacity, vesselType.Capacity);
        }

        // Test case for business rule validation (Name)
        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")] // Test whitespace
        public void Constructor_WithInvalidName_ShouldThrowArgumentException(string invalidName)
        {
            // Act & Assert
            // We verify that the constructor throws the expected exception
            var ex = Assert.Throws<ArgumentException>(() => 
                new VesselType(invalidName, "Valid Desc", 100, 10, 10, 10)
            );
            
            // Verify the specific error message from your domain class
            Assert.Contains("Name must not be null, empty, or just whitespace", ex.Message);
        }

        // Test case for business rule validation (Numeric values)
        [Theory]
        [InlineData(0)]  // Test zero capacity
        [InlineData(-10)] // Test negative capacity
        public void Constructor_WithInvalidCapacity_ShouldThrowArgumentException(int invalidCapacity)
        {
            // Act & Assert
            // We verify that the constructor throws an exception for invalid numbers
            var ex = Assert.Throws<ArgumentException>(() => 
                new VesselType("Valid Name", "Valid Desc", invalidCapacity, 10, 10, 10)
            );

            // Verify the error message for invalid numeric details
            Assert.Contains("Invalid arguments for VesselType details", ex.Message);
        }

        // Test case for the UpdateDetails method (Happy Path)
        [Fact]
        public void UpdateDetails_WithValidParameters_ShouldUpdateProperties()
        {
            // Create an initial valid object
            var vesselType = new VesselType("Original", "Original Desc", 100, 10, 10, 10);
            string newDescription = "Updated Description";
            int newCapacity = 200;

            // Act
            // Call the update method
            bool result = vesselType.UpdateDetails(newDescription, newCapacity, 15, 15, 15);

            // Assert
            // Verify the method returned true and properties were updated
            Assert.True(result);
            Assert.Equal(newDescription, vesselType.Description);
            Assert.Equal(newCapacity, vesselType.Capacity);
        }
        
        // Test case for the UpdateDetails method (Failure)
        [Fact]
        public void UpdateDetails_WithInvalidCapacity_ShouldReturnFalseAndNotUpdate()
        {
            string originalDescription = "Original Desc";
            int originalCapacity = 100;
            var vesselType = new VesselType("Test", originalDescription, originalCapacity, 10, 10, 10);

            // Act
            // Call the update method with an invalid capacity
            bool result = vesselType.UpdateDetails("New Desc", -50, 15, 15, 15);

            // Assert
            // Verify the method returned false
            Assert.False(result);
            // Verify that the properties were NOT changed
            Assert.Equal(originalDescription, vesselType.Description);
            Assert.Equal(originalCapacity, vesselType.Capacity);
        }
    }
}