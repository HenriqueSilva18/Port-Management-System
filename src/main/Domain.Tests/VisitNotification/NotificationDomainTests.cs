using Domain.Model.VisitNotification;
using Domain.Model.Shared;
using Domain.Model.Vessel;
using Domain.Model.CargoManifest;
using System;
using System.Collections.Generic;
using System.Linq;
using Moq;
using Xunit;

namespace Domain.Tests.VisitNotification
{
    public class NotificationDomainTests
    {
        // Helper to create valid value objects
        private Identifier CreateValidNotificationId()
        {
            return new Identifier("VNF1234567");
        }

        private IMO CreateValidIMO()
        {
            return new IMO("IMO1234567");
        }

        private CrewInformation CreateValidCrewInfo(bool includeSafetyOfficers = false)
        {
            List<SafetyOfficer> officers = new List<SafetyOfficer>();
            if (includeSafetyOfficers)
            {
                var officerId = new CitizenId("CIT1234567");
                officers.Add(new SafetyOfficer(officerId, "John Officer", "USA"));
            }

            return new CrewInformation("Captain Smith", 10, officers);
        }

        // Test: Successful creation of Notification
        [Fact]
        public void Constructor_WithValidParameters_ShouldCreateInstance()
        {
            // Arrange
            var id = CreateValidNotificationId();
            var representativeId = new CitizenId("REP1234567");
            var organizationId = new Identifier("ORG1234567");
            var vesselIMO = CreateValidIMO();
            var crewInfo = CreateValidCrewInfo();

            // Act
            var notification = new Notification(
                id,
                representativeId,
                organizationId,
                vesselIMO,
                cargoVolume: 1000,
                specialRequirements: "Handle with care",
                expectedArrival: DateTime.Now.AddDays(1),
                expectedDeparture: DateTime.Now.AddDays(7),
                CargoType.CONSUMER_GOODS,
                crewInfo
            );

            // Assert
            Assert.NotNull(notification);
            Assert.Equal(id, notification.Id);
            Assert.Equal(representativeId, notification.RepresentativeId);
            Assert.Equal(organizationId, notification.OrganizationId);
            Assert.Equal(vesselIMO, notification.VesselIMO);
            Assert.Equal(1000, notification.CargoVolume);
            Assert.Equal(CargoType.CONSUMER_GOODS, notification.CargoType);
            Assert.Equal(NotificationStatus.IN_PROGRESS, notification.Status);
            Assert.Null(notification.AssignedDock);
            Assert.Null(notification.RejectionReason);
        }

        // Test: ID must start with 'VNF' prefix
        [Fact]
        public void Constructor_WithInvalidIdPrefix_ShouldThrowArgumentException()
        {
            // Arrange
            var invalidId = new Identifier("INV1234567");
            var validCitizenId = new CitizenId("REP1234567");
            var organizationId = new Identifier("ORG1234567");
            var vesselIMO = CreateValidIMO();
            var crewInfo = CreateValidCrewInfo();

            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
            {
                var notification = new Notification(
                    invalidId,
                    validCitizenId,
                    organizationId,
                    vesselIMO,
                    cargoVolume: 1000,
                    specialRequirements: "",
                    expectedArrival: DateTime.Now.AddDays(1),
                    expectedDeparture: DateTime.Now.AddDays(7),
                    CargoType.CONSUMER_GOODS,
                    crewInfo
                );
            });

            Assert.Contains("must start with", ex.Message);
        }

        // Test: Null ID validation
        [Fact]
        public void Constructor_WithNullId_ShouldThrowArgumentNullException()
        {
            // Arrange
            var validCitizenId = new CitizenId("REP1234567");
            var organizationId = new Identifier("ORG1234567");
            var vesselIMO = CreateValidIMO();
            var crewInfo = CreateValidCrewInfo();

            // Act & Assert
            var ex = Assert.Throws<ArgumentNullException>(() =>
            {
                var notification = new Notification(
                    null!,
                    validCitizenId,
                    organizationId,
                    vesselIMO,
                    cargoVolume: 1000,
                    specialRequirements: "",
                    expectedArrival: DateTime.Now.AddDays(1),
                    expectedDeparture: DateTime.Now.AddDays(7),
                    CargoType.CONSUMER_GOODS,
                    crewInfo
                );
            });

            Assert.Equal("id", ex.ParamName);
        }

        // Test: Expected arrival must be before departure
        [Fact]
        public void Constructor_WithInvalidDateRange_ShouldThrowArgumentException()
        {
            // Arrange
            var id = CreateValidNotificationId();
            var representativeId = new CitizenId("REP1234567");
            var organizationId = new Identifier("ORG1234567");
            var vesselIMO = CreateValidIMO();
            var crewInfo = CreateValidCrewInfo();

            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
            {
                var notification = new Notification(
                    id,
                    representativeId,
                    organizationId,
                    vesselIMO,
                    cargoVolume: 1000,
                    specialRequirements: "",
                    expectedArrival: DateTime.Now.AddDays(7),
                    expectedDeparture: DateTime.Now.AddDays(1), // Invalid: departure before arrival
                    CargoType.CONSUMER_GOODS,
                    crewInfo
                );
            });

            Assert.Contains("arrival must be before", ex.Message);
        }

        // Test: HAZMAT cargo requires safety officers
        [Fact]
        public void Constructor_WithHazmatCargoButNoSafetyOfficers_ShouldThrowInvalidOperationException()
        {
            // Arrange
            var id = CreateValidNotificationId();
            var representativeId = new CitizenId("REP1234567");
            var organizationId = new Identifier("ORG1234567");
            var vesselIMO = CreateValidIMO();
            var crewInfo = CreateValidCrewInfo(includeSafetyOfficers: false); // No safety officers

            // Act & Assert
            var ex = Assert.Throws<InvalidOperationException>(() =>
            {
                var notification = new Notification(
                    id,
                    representativeId,
                    organizationId,
                    vesselIMO,
                    cargoVolume: 1000,
                    specialRequirements: "",
                    expectedArrival: DateTime.Now.AddDays(1),
                    expectedDeparture: DateTime.Now.AddDays(7),
                    CargoType.HAZMAT, // HAZMAT cargo
                    crewInfo
                );
            });

            Assert.Contains("HAZMAT cargo requires", ex.Message);
        }

        // Test: HAZMAT cargo with safety officers should succeed
        [Fact]
        public void Constructor_WithHazmatCargoAndSafetyOfficers_ShouldCreateInstance()
        {
            // Arrange
            var id = CreateValidNotificationId();
            var representativeId = new CitizenId("REP1234567");
            var organizationId = new Identifier("ORG1234567");
            var vesselIMO = CreateValidIMO();
            var crewInfo = CreateValidCrewInfo(includeSafetyOfficers: true); // Has safety officers

            // Act
            var notification = new Notification(
                id,
                representativeId,
                organizationId,
                vesselIMO,
                cargoVolume: 1000,
                specialRequirements: "",
                expectedArrival: DateTime.Now.AddDays(1),
                expectedDeparture: DateTime.Now.AddDays(7),
                CargoType.HAZMAT,
                crewInfo
            );

            // Assert
            Assert.NotNull(notification);
            Assert.Equal(CargoType.HAZMAT, notification.CargoType);
        }

        // Test: Null required parameters
        [Theory]
        [InlineData(null, "representativeId")]
        [InlineData(null, "organizationId")]
        [InlineData(null, "vesselIMO")]
        [InlineData(null, "crewInfo")]
        public void Constructor_WithNullRequiredParameters_ShouldThrowArgumentNullException(object? nullParam, string paramName)
        {
            // Arrange
            var id = CreateValidNotificationId();
            var representativeId = nullParam != null ? new CitizenId("REP1234567") : null;
            var organizationId = nullParam != null ? new Identifier("ORG1234567") : null;
            var vesselIMO = nullParam != null ? CreateValidIMO() : null;
            var crewInfo = nullParam != null ? CreateValidCrewInfo() : null;

            // Act & Assert
            Assert.Throws<ArgumentNullException>(() =>
            {
                var notification = new Notification(
                    id,
                    representativeId!,
                    organizationId!,
                    vesselIMO!,
                    cargoVolume: 1000,
                    specialRequirements: "",
                    expectedArrival: DateTime.Now.AddDays(1),
                    expectedDeparture: DateTime.Now.AddDays(7),
                    CargoType.CONSUMER_GOODS,
                    crewInfo!
                );
            });
        }
    }

    public class CrewInformationDomainTests
    {
        // Test: Successful creation
        [Fact]
        public void Constructor_WithValidParameters_ShouldCreateInstance()
        {
            // Arrange & Act
            var crewInfo = new CrewInformation("Captain Smith", 10);

            // Assert
            Assert.NotNull(crewInfo);
            Assert.Equal("Captain Smith", crewInfo.CaptainName);
            Assert.Equal(10, crewInfo.NumCrewMembers);
            Assert.Empty(crewInfo.SafetyOfficers);
        }

        // Test: Captain name cannot be empty
        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")]
        public void Constructor_WithInvalidCaptainName_ShouldThrowArgumentException(string invalidName)
        {
            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
                new CrewInformation(invalidName, 10)
            );

            Assert.Contains("cannot be empty", ex.Message);
        }

        // Test: Crew members cannot be negative
        [Fact]
        public void Constructor_WithNegativeCrewMembers_ShouldThrowArgumentException()
        {
            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
                new CrewInformation("Captain Smith", -1)
            );

            Assert.Contains("cannot be negative", ex.Message);
        }

        // Test: IsValidForCargoType - GENERAL cargo doesn't require officers
        [Fact]
        public void IsValidForCargoType_WithGeneralCargo_ShouldReturnTrue()
        {
            // Arrange
            var crewInfo = new CrewInformation("Captain Smith", 10); // No safety officers

            // Act
            bool isValid = crewInfo.IsValidForCargoType(CargoType.CONSUMER_GOODS);

            // Assert
            Assert.True(isValid);
        }

        // Test: IsValidForCargoType - HAZMAT requires officers
        [Fact]
        public void IsValidForCargoType_WithHazmatCargoAndNoOfficers_ShouldReturnFalse()
        {
            // Arrange
            var crewInfo = new CrewInformation("Captain Smith", 10); // No safety officers

            // Act
            bool isValid = crewInfo.IsValidForCargoType(CargoType.HAZMAT);

            // Assert
            Assert.False(isValid);
        }

        // Test: IsValidForCargoType - HAZMAT with officers returns true
        [Fact]
        public void IsValidForCargoType_WithHazmatCargoAndOfficers_ShouldReturnTrue()
        {
            // Arrange
            var officerId = new CitizenId("CIT1234567");
            var officer = new SafetyOfficer(officerId, "John Officer", "USA");
            var crewInfo = new CrewInformation("Captain Smith", 10, new[] { officer });

            // Act
            bool isValid = crewInfo.IsValidForCargoType(CargoType.HAZMAT);

            // Assert
            Assert.True(isValid);
        }
    }

    public class SafetyOfficerDomainTests
    {
        // Test: Successful creation
        [Fact]
        public void Constructor_WithValidParameters_ShouldCreateInstance()
        {
            // Arrange & Act
            var id = new CitizenId("CIT1234567");
            var officer = new SafetyOfficer(id, "John Doe", "USA");

            // Assert
            Assert.NotNull(officer);
            Assert.Equal(id, officer.Id);
            Assert.Equal("John Doe", officer.Name);
            Assert.Equal("USA", officer.Nationality);
        }

        // Test: Null ID validation
        [Fact]
        public void Constructor_WithNullId_ShouldThrowArgumentNullException()
        {
            // Act & Assert
            var ex = Assert.Throws<ArgumentNullException>(() =>
                new SafetyOfficer(null!, "John Doe", "USA")
            );

            Assert.Equal("id", ex.ParamName);
        }

        // Test: Empty name validation
        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")]
        public void Constructor_WithInvalidName_ShouldThrowArgumentException(string invalidName)
        {
            // Arrange
            var id = new CitizenId("CIT1234567");

            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
                new SafetyOfficer(id, invalidName, "USA")
            );

            Assert.Contains("cannot be empty", ex.Message);
        }

        // Test: Empty nationality validation
        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")]
        public void Constructor_WithInvalidNationality_ShouldThrowArgumentException(string invalidNationality)
        {
            // Arrange
            var id = new CitizenId("CIT1234567");

            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
                new SafetyOfficer(id, "John Doe", invalidNationality)
            );

            Assert.Contains("cannot be empty", ex.Message);
        }
    }

    public class DecisionLogEntryDomainTests
    {
        // Test: Successful creation
        [Fact]
        public void Constructor_WithValidParameters_ShouldCreateInstance()
        {
            // Arrange & Act
            var timestamp = DateTime.UtcNow;
            var officerId = new CitizenId("CIT1234567");
            var entry = new DecisionLogEntry(timestamp, officerId, NotificationStatus.APPROVED, "Assigned to Dock DCK1234567");

            // Assert
            Assert.NotNull(entry);
            Assert.Equal(timestamp, entry.Timestamp);
            Assert.Equal(officerId, entry.OfficerId);
            Assert.Equal(NotificationStatus.APPROVED, entry.DecisionOutcome);
            Assert.Equal("Assigned to Dock DCK1234567", entry.ReasonOrDockInfo);
        }

        // Test: Null ID validation
        [Fact]
        public void Constructor_WithNullOfficerId_ShouldThrowArgumentNullException()
        {
            // Act & Assert
            var ex = Assert.Throws<ArgumentNullException>(() =>
                new DecisionLogEntry(DateTime.UtcNow, null!, NotificationStatus.APPROVED, "Reason")
            );

            Assert.Equal("officerId", ex.ParamName);
        }

        // Test: Invalid decision outcome (must be APPROVED or REJECTED)
        [Theory]
        [InlineData(NotificationStatus.IN_PROGRESS)]
        [InlineData(NotificationStatus.SUBMITTED)]
        [InlineData(NotificationStatus.WITHDRAWN)]
        public void Constructor_WithInvalidDecisionOutcome_ShouldThrowArgumentException(NotificationStatus invalidStatus)
        {
            // Arrange
            var officerId = new CitizenId("CIT1234567");

            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
                new DecisionLogEntry(DateTime.UtcNow, officerId, invalidStatus, "Some info")
            );

            Assert.Contains("must be APPROVED or REJECTED", ex.Message);
        }

        // Test: Empty reason validation
        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")]
        public void Constructor_WithInvalidReason_ShouldThrowArgumentException(string? invalidReason)
        {
            // Arrange
            var officerId = new CitizenId("CIT1234567");

            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
                new DecisionLogEntry(DateTime.UtcNow, officerId, NotificationStatus.APPROVED, invalidReason!)
            );

            Assert.Contains("must be provided", ex.Message);
        }

        // Test: Approved decision with dock info
        [Fact]
        public void Constructor_WithApprovedStatus_ShouldAcceptDockInfo()
        {
            // Arrange & Act
            var officerId = new CitizenId("CIT1234567");
            var entry = new DecisionLogEntry(DateTime.UtcNow, officerId, NotificationStatus.APPROVED, "DCK1234567");

            // Assert
            Assert.Equal(NotificationStatus.APPROVED, entry.DecisionOutcome);
        }

        // Test: Rejected decision with reason
        [Fact]
        public void Constructor_WithRejectedStatus_ShouldAcceptReason()
        {
            // Arrange & Act
            var officerId = new CitizenId("CIT1234567");
            var entry = new DecisionLogEntry(DateTime.UtcNow, officerId, NotificationStatus.REJECTED, "Insufficient documentation");

            // Assert
            Assert.Equal(NotificationStatus.REJECTED, entry.DecisionOutcome);
        }
    }
}

