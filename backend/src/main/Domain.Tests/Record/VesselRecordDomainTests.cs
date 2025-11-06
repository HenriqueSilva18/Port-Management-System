namespace Domain.Tests.StorageAreaTests.Record;
using Domain.Model.Vessel;
using Xunit;

public class VesselRecordDomainTests
{
    [Fact]
    public void Constructor_WithValidParameters_ShouldCreateInstance()
    {
        // Arrange
        string imo = "IMO8024026";
        string vesselName = "Sea Voyager";
        VesselType vesselType = new VesselType("Container Ship", "Standard container vessel", 5000, 20, 15, 10);
        string op = "Maersk Line";

        // Act
        var vesselRecord = new VesselRecord(imo, vesselName, op, vesselType);

        // Assert
        Assert.NotNull(vesselRecord);
        Assert.Equal(imo.ToString(), vesselRecord.GetIMO().ToString());
        Assert.Equal(vesselName, vesselRecord.GetName());
        Assert.Equal(vesselType, vesselRecord.GetVesselType());
        Assert.Equal(op, vesselRecord.GetOwner());
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")] // Test whitespace
    [InlineData("123456")] // Too short
    [InlineData("12345678")] // Too long
    [InlineData("123456A")] // Contains letter
    [InlineData("123 4567")] // Contains space
    public void Constructor_WithInvalidIMO_ShouldThrowArgumentException(string invalidIMO)
    {
        // Arrange
        var vesselType = new VesselType("Container Ship", "Desc", 100, 10, 10, 10);

        // Act & Assert
        var ex = Assert.Throws<ArgumentException>(() => 
            new VesselRecord(invalidIMO, "Valid Name", "Valid Operator",vesselType)
        );
        
        Assert.Contains("IMO", ex.Message);
    }

    [Fact]
    public void UpdateDetails_WithValidParameters_ShouldReturnTrueAndUpdate()
    {
        // Arrange
        var originalVesselType = new VesselType("Original Type", "Desc", 100, 10, 10, 10);
        var newVesselType = new VesselType("New Type", "Desc", 200, 15, 15, 15);
        var vesselRecord = new VesselRecord("IMO4734166", "Original Name", "Original Operator", originalVesselType);

        // Act
        bool result = vesselRecord.UpdateDetails("New Name", "New Operator", newVesselType);

        // Assert
        Assert.True(result);
        Assert.Equal("New Name", vesselRecord.GetName());
        Assert.Equal(newVesselType, vesselRecord.GetVesselType());
        Assert.Equal("New Operator", vesselRecord.GetOwner());
    }

    [Fact]
    public void UpdateDetails_WithInvalidVesselName_ShouldReturnFalseAndNotUpdate()
    {
        // Arrange
        var vesselType = new VesselType("Test Type", "Desc", 100, 10, 10, 10);
        var vesselRecord = new VesselRecord("IMO4734166", "Original Name", "Original Operator", vesselType);

        // Act
        bool result = vesselRecord.UpdateDetails("", "New Operator", vesselType);

        // Assert
        Assert.False(result);
        Assert.Equal("Original Name", vesselRecord.GetName());
    }
}