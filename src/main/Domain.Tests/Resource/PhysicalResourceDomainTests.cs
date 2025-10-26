using Domain.Model.Resource;
using Domain.Model.Shared;
using Xunit;

namespace Domain.Tests.Resource
{
    public class PhysicalResourceDomainTests
    {
        // Test case for successful creation of CRANE
        [Fact]
        public void Constructor_Crane_WithValidParameters_ShouldCreateInstance()
        {
            var code = new Identifier("RES0000001");
            string description = "STS Crane 1";
            ResourceType type = ResourceType.CRANE;
            int containersPerHour = 100;
            ResourceStatus status = ResourceStatus.ACTIVE;
            int setupTimeSeconds = 300;
            IEnumerable<string> qualifications = new List<string> { "OPE1234567" };

            var resource = new PhysicalResource(code, description, type, containersPerHour, null, null, "Dock A", status, setupTimeSeconds, qualifications);

            Assert.NotNull(resource);
            Assert.Equal(code, resource.Code);
            Assert.Equal(description, resource.Description);
            Assert.Equal(type, resource.Type);
            Assert.Equal(containersPerHour, resource.ContainersPerHour);
            Assert.Null(resource.ContainersPerTrip);
            Assert.Null(resource.AvgSpeedPerHour);
            Assert.Equal("Dock A", resource.AssignedArea);
            Assert.Equal(status, resource.Status);
            Assert.Equal(setupTimeSeconds, resource.SetupTimeSeconds);
            Assert.Contains("OPE1234567", resource.RequiredQualifications);
        }

        // Test case for successful creation of TRUCK
        [Fact]
        public void Constructor_Truck_WithValidParameters_ShouldCreateInstance()
        {
            var code = new Identifier("RES0000002");
            string description = "Yard Truck 1";
            ResourceType type = ResourceType.TRUCK;
            int containersPerTrip = 2;
            double avgSpeedPerHour = 30.5;
            ResourceStatus status = ResourceStatus.ACTIVE;
            int setupTimeSeconds = 60;
            IEnumerable<string> qualifications = new List<string> { "OPE1234567" };

            var resource = new PhysicalResource(code, description, type, null, containersPerTrip, avgSpeedPerHour, null, status, setupTimeSeconds, qualifications);

            Assert.NotNull(resource);
            Assert.Equal(code, resource.Code);
            Assert.Equal(type, resource.Type);
            Assert.Equal(containersPerTrip, resource.ContainersPerTrip);
            Assert.Equal(avgSpeedPerHour, resource.AvgSpeedPerHour);
            Assert.Null(resource.ContainersPerHour);
            Assert.Null(resource.AssignedArea); // Trucks cannot have assigned area
        }

        // Test case for invalid code (null)
        [Fact]
        public void Constructor_WithNullCode_ShouldThrowArgumentException()
        {
            var ex = Assert.Throws<ArgumentException>(() =>
                new PhysicalResource(null, "Desc", ResourceType.CRANE, 100, null, null, "Dock A", ResourceStatus.ACTIVE, 0, null)
            );
            Assert.Contains("Code is required", ex.Message);
        }

        // Test case for invalid description (empty)
        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")]
        public void Constructor_WithInvalidDescription_ShouldThrowArgumentException(string invalidDescription)
        {
            var code = new Identifier("RES0000001");
            var ex = Assert.Throws<ArgumentException>(() =>
                new PhysicalResource(code, invalidDescription, ResourceType.CRANE, 100, null, null, null, ResourceStatus.ACTIVE, 0, null)
            );
            Assert.Contains("Description cannot be empty", ex.Message);
        }

        // Test case for CRANE without ContainersPerHour
        [Fact]
        public void Constructor_Crane_WithoutContainersPerHour_ShouldThrowArgumentException()
        {
            var code = new Identifier("RES0000001");
            var ex = Assert.Throws<ArgumentException>(() =>
                new PhysicalResource(code, "Crane", ResourceType.CRANE, null, null, null, null, ResourceStatus.ACTIVE, 0, null)
            );
            Assert.Contains("CRANE requires positive ContainersPerHour", ex.Message);
        }

        // Test case for TRUCK without required capacity fields
        [Fact]
        public void Constructor_Truck_WithoutCapacity_ShouldThrowArgumentException()
        {
            var code = new Identifier("RES0000001");
            var ex = Assert.Throws<ArgumentException>(() =>
                new PhysicalResource(code, "Truck", ResourceType.TRUCK, null, null, null, null, ResourceStatus.ACTIVE, 0, null)
            );
            Assert.Contains("TRUCK requires positive ContainersPerTrip", ex.Message);
        }

        // Test case for TRUCK with assigned area (should throw)
        [Fact]
        public void Constructor_Truck_WithAssignedArea_ShouldThrowArgumentException()
        {
            var code = new Identifier("RES0000001");
            var ex = Assert.Throws<ArgumentException>(() =>
                new PhysicalResource(code, "Truck", ResourceType.TRUCK, null, 2, 30.0, "Dock A", ResourceStatus.ACTIVE, 0, null)
            );
            Assert.Contains("TRUCK resources are mobile and cannot have an assigned area", ex.Message);
        }

        // Test case for negative setup time
        [Fact]
        public void Constructor_WithNegativeSetupTime_ShouldThrowArgumentException()
        {
            var code = new Identifier("RES0000001");
            var ex = Assert.Throws<ArgumentException>(() =>
                new PhysicalResource(code, "Crane", ResourceType.CRANE, 100, null, null, null, ResourceStatus.ACTIVE, -10, null)
            );
            Assert.Contains("Setup time cannot be negative", ex.Message);
        }

        // Test case for Update method
        [Fact]
        public void Update_WithValidParameters_ShouldUpdateProperties()
        {
            var resource = new PhysicalResource(new Identifier("RES0000001"), "Old Desc", ResourceType.CRANE, 100, null, null, "Dock A", ResourceStatus.ACTIVE, 0, null);
            string newDescription = "New Desc";
            ResourceStatus newStatus = ResourceStatus.MAINTENANCE;
            int newSetupTime = 120;
            string newAssignedArea = "Dock B";
            int newContainersPerHour = 150;
            IEnumerable<string> newQualifications = new List<string> { "OPE1234567" };

            resource.Update(newDescription, newStatus, newSetupTime, newAssignedArea, newContainersPerHour, null, null, newQualifications);

            Assert.Equal(newDescription, resource.Description);
            Assert.Equal(newStatus, resource.Status);
            Assert.Equal(newSetupTime, resource.SetupTimeSeconds);
            Assert.Equal(newAssignedArea, resource.AssignedArea);
            Assert.Equal(newContainersPerHour, resource.ContainersPerHour);
            Assert.Contains("OPE1234567", resource.RequiredQualifications);
            Assert.Single(resource.RequiredQualifications);
        }

        // Test case for Update when changing to TRUCK parameters (should clear CRANE fields)
        [Fact]
        public void Update_CraneToTruckParameters_ShouldUpdateCorrectly()
        {
            var resource = new PhysicalResource(new Identifier("RES0000001"), "Crane", ResourceType.TRUCK, null, 2, 30.0, null, ResourceStatus.ACTIVE, 0, null);

            resource.Update("New Desc", ResourceStatus.ACTIVE, 0, null, null, 3, 35.0, null);

            Assert.Equal("New Desc", resource.Description);
            Assert.Null(resource.ContainersPerHour);
            Assert.Equal(3, resource.ContainersPerTrip);
            Assert.Equal(35.0, resource.AvgSpeedPerHour);
        }

        // Test case for ChangeStatus method
        [Fact]
        public void ChangeStatus_WithValidStatus_ShouldUpdateStatus()
        {
            var resource = new PhysicalResource(new Identifier("RES0000001"), "Crane", ResourceType.CRANE, 100, null, null, null, ResourceStatus.ACTIVE, 0, null);

            resource.ChangeStatus(ResourceStatus.INACTIVE);

            Assert.Equal(ResourceStatus.INACTIVE, resource.Status);
        }
    }
}
