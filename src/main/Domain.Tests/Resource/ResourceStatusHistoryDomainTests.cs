using Domain.Model.Resource;
using Domain.Model.Shared;
using Xunit;

namespace Domain.Tests.Resource
{
    public class ResourceStatusHistoryDomainTests
    {
        [Fact]
        public void Constructor_WithValidParameters_ShouldCreateInstance()
        {
            var id = new Identifier("HIS0000001");
            var resourceCode = new Identifier("RES0000001");
            var previousStatus = ResourceStatus.ACTIVE;
            var newStatus = ResourceStatus.INACTIVE;
            string reason = "Maintenance scheduled";

            var history = new ResourceStatusHistory(id, resourceCode, previousStatus, newStatus, reason);

            Assert.NotNull(history);
            Assert.Equal(id, history.Id);
            Assert.Equal(resourceCode, history.ResourceCode);
            Assert.Equal(previousStatus, history.PreviousStatus);
            Assert.Equal(newStatus, history.NewStatus);
            Assert.Equal(reason, history.Reason);
            Assert.True(history.ChangedAt > DateTime.UtcNow.AddSeconds(-1));
        }

        [Fact]
        public void Constructor_WithNullReason_ShouldSetReasonAsNull()
        {
            var id = new Identifier("HIS0000001");
            var resourceCode = new Identifier("RES0000001");

            var history = new ResourceStatusHistory(id, resourceCode, ResourceStatus.ACTIVE, ResourceStatus.ACTIVE, null);

            Assert.Null(history.Reason);
        }

        [Fact]
        public void Constructor_WithEmptyReason_ShouldSetReasonAsNull()
        {
            var id = new Identifier("HIS0000001");
            var resourceCode = new Identifier("RES0000001");

            var history = new ResourceStatusHistory(id, resourceCode, ResourceStatus.ACTIVE, ResourceStatus.ACTIVE, "   ");

            Assert.Null(history.Reason);
        }

        [Fact]
        public void Constructor_WithNullId_ShouldThrowArgumentNullException()
        {
            var resourceCode = new Identifier("RES0000001");

            Assert.Throws<ArgumentNullException>(() =>
                new ResourceStatusHistory(null, resourceCode, ResourceStatus.ACTIVE, ResourceStatus.ACTIVE, "Reason")
            );
        }

        [Fact]
        public void Constructor_WithNullResourceCode_ShouldThrowArgumentNullException()
        {
            var id = new Identifier("HIS0000001");

            Assert.Throws<ArgumentNullException>(() =>
                new ResourceStatusHistory(id, null, ResourceStatus.ACTIVE, ResourceStatus.ACTIVE, "Reason")
            );
        }

        [Fact]
        public void GetId_ShouldReturnId()
        {
            var id = new Identifier("HIS0000001");
            var resourceCode = new Identifier("RES0000001");
            var history = new ResourceStatusHistory(id, resourceCode, ResourceStatus.ACTIVE, ResourceStatus.INACTIVE, "Reason");

            var result = history.GetId();

            Assert.Equal(id, result);
        }

        // === New Tests ===

        [Fact]
        public void Constructor_WithSameStatusAndNoReason_ShouldThrowArgumentException()
        {
            var id = new Identifier("HIS0000001");
            var resourceCode = new Identifier("RES0000001");

            var ex = Assert.Throws<ArgumentException>(() =>
                new ResourceStatusHistory(id, resourceCode, ResourceStatus.ACTIVE, ResourceStatus.INACTIVE, null)
            );

            Assert.Contains("Reason is required when status does not change", ex.Message);
        }
        
    }
}
