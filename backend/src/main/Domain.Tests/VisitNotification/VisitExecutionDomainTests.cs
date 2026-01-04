using Domain.Model.VisitNotification;
using Domain.Model.Shared;
using Domain.Model.Vessel;
using System;
using Xunit;

namespace Domain.Tests.VisitNotification
{
    /// <summary>
    /// Testes Funcionais de Caixa Opaca com SUT = Classe
    /// User Story 4.1.7: Create VVE when vessel arrives at port
    /// </summary>
    public class VisitExecutionDomainTests
    {
        #region Helper Methods

        private Identifier CreateValidExecutionId()
        {
            return new Identifier("VVE0000001");
        }

        private Identifier CreateValidNotificationId()
        {
            return new Identifier("VNF0000001");
        }

        private IMO CreateValidIMO()
        {
            return new IMO("IMO1234567");
        }

        private CitizenId CreateValidCreatorId()
        {
            return new CitizenId("123456789");
        }

        #endregion

        #region Constructor Tests - Happy Path

        /// <summary>
        /// Test: Successful creation of VisitExecution with valid parameters
        /// AC: Recorded fields must include vessel identifier, actual arrival time, and creator user ID
        /// </summary>
        [Fact]
        public void Constructor_WithValidParameters_ShouldCreateInstance()
        {
            // Arrange
            var id = CreateValidExecutionId();
            var notificationId = CreateValidNotificationId();
            var vesselIMO = CreateValidIMO();
            var actualArrivalTime = DateTime.UtcNow;
            var creatorId = CreateValidCreatorId();

            // Act
            var execution = new VisitExecution(
                id,
                notificationId,
                vesselIMO,
                actualArrivalTime,
                creatorId
            );

            // Assert
            Assert.NotNull(execution);
            Assert.Equal(id, execution.Id);
            Assert.Equal(notificationId, execution.NotificationId);
            Assert.Equal(vesselIMO, execution.VesselIMO);
            Assert.Equal(actualArrivalTime, execution.ActualArrivalTime);
            Assert.Equal(creatorId, execution.CreatorId);
        }

        /// <summary>
        /// Test: VVE must be marked as "In Progress" upon creation
        /// AC: Once created, the VVE must be marked as "In Progress"
        /// </summary>
        [Fact]
        public void Constructor_WhenCreated_ShouldSetStatusToInProgress()
        {
            // Arrange
            var id = CreateValidExecutionId();
            var notificationId = CreateValidNotificationId();
            var vesselIMO = CreateValidIMO();
            var actualArrivalTime = DateTime.UtcNow;
            var creatorId = CreateValidCreatorId();

            // Act
            var execution = new VisitExecution(
                id,
                notificationId,
                vesselIMO,
                actualArrivalTime,
                creatorId
            );

            // Assert
            Assert.Equal(VisitExecutionStatus.IN_PROGRESS, execution.Status);
        }

        /// <summary>
        /// Test: CreatedAt timestamp should be set automatically
        /// </summary>
        [Fact]
        public void Constructor_WhenCreated_ShouldSetCreatedAtTimestamp()
        {
            // Arrange
            var beforeCreation = DateTime.UtcNow.AddSeconds(-1);
            var id = CreateValidExecutionId();
            var notificationId = CreateValidNotificationId();
            var vesselIMO = CreateValidIMO();
            var actualArrivalTime = DateTime.UtcNow;
            var creatorId = CreateValidCreatorId();

            // Act
            var execution = new VisitExecution(
                id,
                notificationId,
                vesselIMO,
                actualArrivalTime,
                creatorId
            );
            var afterCreation = DateTime.UtcNow.AddSeconds(1);

            // Assert
            Assert.True(execution.CreatedAt >= beforeCreation);
            Assert.True(execution.CreatedAt <= afterCreation);
        }

        #endregion

        #region ID Validation Tests

        /// <summary>
        /// Test: VVE ID must start with 'VVE' prefix
        /// AC: An automatic VVE identifier must be assigned, whose pattern is like VVN IDs
        /// </summary>
        [Fact]
        public void Constructor_WithInvalidIdPrefix_ShouldThrowArgumentException()
        {
            // Arrange
            var invalidId = new Identifier("INV0000001"); // Invalid prefix
            var notificationId = CreateValidNotificationId();
            var vesselIMO = CreateValidIMO();
            var actualArrivalTime = DateTime.UtcNow;
            var creatorId = CreateValidCreatorId();

            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
                new VisitExecution(invalidId, notificationId, vesselIMO, actualArrivalTime, creatorId)
            );

            Assert.Contains("VVE", ex.Message);
        }

        /// <summary>
        /// Test: VVE ID cannot be null
        /// </summary>
        [Fact]
        public void Constructor_WithNullId_ShouldThrowArgumentNullException()
        {
            // Arrange
            var notificationId = CreateValidNotificationId();
            var vesselIMO = CreateValidIMO();
            var actualArrivalTime = DateTime.UtcNow;
            var creatorId = CreateValidCreatorId();

            // Act & Assert
            var ex = Assert.Throws<ArgumentNullException>(() =>
                new VisitExecution(null!, notificationId, vesselIMO, actualArrivalTime, creatorId)
            );

            Assert.Equal("id", ex.ParamName);
        }

        /// <summary>
        /// Test: Valid VVE ID patterns should be accepted
        /// </summary>
        [Theory]
        [InlineData("VVE0000001")]
        [InlineData("VVE0000123")]
        [InlineData("VVE9999999")]
        public void Constructor_WithValidIdPatterns_ShouldCreateInstance(string idValue)
        {
            // Arrange
            var id = new Identifier(idValue);
            var notificationId = CreateValidNotificationId();
            var vesselIMO = CreateValidIMO();
            var actualArrivalTime = DateTime.UtcNow;
            var creatorId = CreateValidCreatorId();

            // Act
            var execution = new VisitExecution(id, notificationId, vesselIMO, actualArrivalTime, creatorId);

            // Assert
            Assert.Equal(idValue, execution.Id.Value);
        }

        #endregion

        #region NotificationId Validation Tests

        /// <summary>
        /// Test: NotificationId must start with 'VNF' prefix
        /// AC: The REST API must allow creating a new VVE referencing an existing VVN
        /// </summary>
        [Fact]
        public void Constructor_WithInvalidNotificationIdPrefix_ShouldThrowArgumentException()
        {
            // Arrange
            var id = CreateValidExecutionId();
            var invalidNotificationId = new Identifier("INV0000001"); // Invalid prefix
            var vesselIMO = CreateValidIMO();
            var actualArrivalTime = DateTime.UtcNow;
            var creatorId = CreateValidCreatorId();

            // Act & Assert
            var ex = Assert.Throws<ArgumentException>(() =>
                new VisitExecution(id, invalidNotificationId, vesselIMO, actualArrivalTime, creatorId)
            );

            Assert.Contains("VNF", ex.Message);
        }

        /// <summary>
        /// Test: NotificationId cannot be null
        /// </summary>
        [Fact]
        public void Constructor_WithNullNotificationId_ShouldThrowArgumentNullException()
        {
            // Arrange
            var id = CreateValidExecutionId();
            var vesselIMO = CreateValidIMO();
            var actualArrivalTime = DateTime.UtcNow;
            var creatorId = CreateValidCreatorId();

            // Act & Assert
            var ex = Assert.Throws<ArgumentNullException>(() =>
                new VisitExecution(id, null!, vesselIMO, actualArrivalTime, creatorId)
            );

            Assert.Equal("notificationId", ex.ParamName);
        }

        #endregion

        #region VesselIMO Validation Tests

        /// <summary>
        /// Test: VesselIMO cannot be null
        /// AC: Recorded fields must include vessel identifier
        /// </summary>
        [Fact]
        public void Constructor_WithNullVesselIMO_ShouldThrowArgumentNullException()
        {
            // Arrange
            var id = CreateValidExecutionId();
            var notificationId = CreateValidNotificationId();
            var actualArrivalTime = DateTime.UtcNow;
            var creatorId = CreateValidCreatorId();

            // Act & Assert
            var ex = Assert.Throws<ArgumentNullException>(() =>
                new VisitExecution(id, notificationId, null!, actualArrivalTime, creatorId)
            );

            Assert.Equal("vesselIMO", ex.ParamName);
        }

        #endregion

        #region CreatorId Validation Tests

        /// <summary>
        /// Test: CreatorId cannot be null
        /// AC: Recorded fields must include creator user ID
        /// </summary>
        [Fact]
        public void Constructor_WithNullCreatorId_ShouldThrowArgumentNullException()
        {
            // Arrange
            var id = CreateValidExecutionId();
            var notificationId = CreateValidNotificationId();
            var vesselIMO = CreateValidIMO();
            var actualArrivalTime = DateTime.UtcNow;

            // Act & Assert
            var ex = Assert.Throws<ArgumentNullException>(() =>
                new VisitExecution(id, notificationId, vesselIMO, actualArrivalTime, null!)
            );

            Assert.Equal("creatorId", ex.ParamName);
        }

        #endregion

        #region ActualArrivalTime Tests

        /// <summary>
        /// Test: ActualArrivalTime should be stored correctly
        /// AC: Recorded fields must include actual arrival time at the port
        /// </summary>
        [Fact]
        public void Constructor_WithValidArrivalTime_ShouldStoreCorrectly()
        {
            // Arrange
            var id = CreateValidExecutionId();
            var notificationId = CreateValidNotificationId();
            var vesselIMO = CreateValidIMO();
            var actualArrivalTime = new DateTime(2025, 12, 30, 10, 30, 0, DateTimeKind.Utc);
            var creatorId = CreateValidCreatorId();

            // Act
            var execution = new VisitExecution(id, notificationId, vesselIMO, actualArrivalTime, creatorId);

            // Assert
            Assert.Equal(actualArrivalTime, execution.ActualArrivalTime);
        }

        /// <summary>
        /// Test: Past arrival times should be accepted
        /// </summary>
        [Fact]
        public void Constructor_WithPastArrivalTime_ShouldCreateInstance()
        {
            // Arrange
            var id = CreateValidExecutionId();
            var notificationId = CreateValidNotificationId();
            var vesselIMO = CreateValidIMO();
            var actualArrivalTime = DateTime.UtcNow.AddHours(-2); // 2 hours ago
            var creatorId = CreateValidCreatorId();

            // Act
            var execution = new VisitExecution(id, notificationId, vesselIMO, actualArrivalTime, creatorId);

            // Assert
            Assert.Equal(actualArrivalTime, execution.ActualArrivalTime);
        }

        /// <summary>
        /// Test: Current arrival time should be accepted
        /// </summary>
        [Fact]
        public void Constructor_WithCurrentArrivalTime_ShouldCreateInstance()
        {
            // Arrange
            var id = CreateValidExecutionId();
            var notificationId = CreateValidNotificationId();
            var vesselIMO = CreateValidIMO();
            var actualArrivalTime = DateTime.UtcNow;
            var creatorId = CreateValidCreatorId();

            // Act
            var execution = new VisitExecution(id, notificationId, vesselIMO, actualArrivalTime, creatorId);

            // Assert
            Assert.NotNull(execution);
        }

        #endregion

        #region Status Enum Tests

        /// <summary>
        /// Test: VisitExecutionStatus enum should have expected values
        /// </summary>
        [Fact]
        public void VisitExecutionStatus_ShouldHaveExpectedValues()
        {
            // Assert
            Assert.True(Enum.IsDefined(typeof(VisitExecutionStatus), VisitExecutionStatus.IN_PROGRESS));
            Assert.True(Enum.IsDefined(typeof(VisitExecutionStatus), VisitExecutionStatus.COMPLETED));
            Assert.True(Enum.IsDefined(typeof(VisitExecutionStatus), VisitExecutionStatus.CANCELLED));
        }

        #endregion
    }
}
