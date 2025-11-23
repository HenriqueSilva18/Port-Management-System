/*using Application.DTO.Resource;
using Application.Services.Resource;
using DataModel.UnitOfWork;
using Domain.Factory.Resource;
using Domain.IRepository.Qualification;
using Domain.IRepository.Resource;
using Domain.Model.Resource;
using Domain.Model.Shared;
using Moq;
using System.Collections.Generic;
using System.Threading.Tasks;
using Xunit;

namespace Application.Tests.Resource
{
    public class PhysicalResourceServiceTests
    {
        private readonly Mock<IUnitOfWork> _mockUnitOfWork;
        private readonly Mock<IPhysicalResourceRepository> _mockRepo;
        private readonly Mock<IPhysicalResourceFactory> _mockFactory;
        private readonly Mock<IResourceStatusHistoryRepository> _mockHistoryRepo;
        private readonly Mock<IQualificationRepository> _mockQualificationRepo;
        private readonly PhysicalResourceService _service;

        public PhysicalResourceServiceTests()
        {
            _mockUnitOfWork = new Mock<IUnitOfWork>();
            _mockRepo = new Mock<IPhysicalResourceRepository>();
            _mockFactory = new Mock<IPhysicalResourceFactory>();
            _mockHistoryRepo = new Mock<IResourceStatusHistoryRepository>();
            _mockQualificationRepo = new Mock<IQualificationRepository>();

            _service = new PhysicalResourceService(_mockRepo.Object, _mockFactory.Object, _mockHistoryRepo.Object, _mockQualificationRepo.Object, _mockUnitOfWork.Object);
        }

        [Fact]
        public async Task CreateAsync_WithValidCraneDTO_ShouldReturnDTO()
        {
            var dto = new NewPhysicalResourceDTO
            {
                Description = "Test Crane",
                Type = "STS_CRANE",
                ContainersPerHour = 50,
                SetupTimeMinutes = 5,
                RequiredStaff = new Dictionary<string, int> { { "QUA0000001", 1 } },
                OperationalWindows = new List<OperationalWindowDTO> { new OperationalWindowDTO { Day = "Monday", StartTime = "08:00", EndTime = "16:00" } }
            };
            var code = new Identifier("RES0000001");
            var domain = new PhysicalResource(code, dto.Description, ResourceType.STS_CRANE, dto.ContainersPerHour, null, null, null, ResourceStatus.ACTIVE, dto.SetupTimeMinutes * 60, new Dictionary<string, int> { { "QUA0000001", 1 } }, new List<OperationalWindow> { new OperationalWindow(DayOfWeek.Monday, TimeSpan.FromHours(8), TimeSpan.FromHours(16)) });

            _mockRepo.Setup(r => r.GetLastResourceIdAsync()).ReturnsAsync((Identifier)null);
            _mockRepo.Setup(r => r.ExistsByCodeAsync(It.IsAny<Identifier>())).ReturnsAsync(false);
            _mockFactory.Setup(f => f.Create(It.IsAny<Identifier>(), It.IsAny<string>(), It.IsAny<ResourceType>(), It.IsAny<int?>(), It.IsAny<int?>(), It.IsAny<double?>(), It.IsAny<string>(), It.IsAny<ResourceStatus>(), It.IsAny<int>(), It.IsAny<IDictionary<string, int>>(), It.IsAny<IEnumerable<OperationalWindow>>()))
                        .Returns(domain);
            _mockQualificationRepo.Setup(r => r.ExistsByCodeAsync(It.IsAny<Identifier>())).ReturnsAsync(true);

            var result = await _service.CreateAsync(dto);

            Assert.NotNull(result);
            Assert.Equal(code.Value, result.Code);
            _mockRepo.Verify(r => r.AddAsync(domain), Times.Once);
            _mockUnitOfWork.Verify(u => u.CompleteAsync(), Times.Once);
        }

        [Fact]
        public async Task CreateAsync_WithValidTruckDTO_ShouldReturnDTO()
        {
            var dto = new NewPhysicalResourceDTO
            {
                Description = "Test Truck",
                Type = "TRUCK",
                ContainersPerTrip = 2,
                AvgSpeedPerHour = 30.5,
                SetupTimeMinutes = 2,
                RequiredStaff = new Dictionary<string, int> { { "QUA0000001", 1 } },
                OperationalWindows = new List<OperationalWindowDTO> { new OperationalWindowDTO { Day = "Monday", StartTime = "08:00", EndTime = "16:00" } }
            };
            var code = new Identifier("RES0000001");
            var domain = new PhysicalResource(code, dto.Description, ResourceType.TRUCK, null, dto.ContainersPerTrip, dto.AvgSpeedPerHour, null, ResourceStatus.ACTIVE, dto.SetupTimeMinutes * 60, new Dictionary<string, int> { { "QUA0000001", 1 } }, new List<OperationalWindow> { new OperationalWindow(DayOfWeek.Monday, TimeSpan.FromHours(8), TimeSpan.FromHours(16)) });

            _mockRepo.Setup(r => r.GetLastResourceIdAsync()).ReturnsAsync((Identifier)null);
            _mockRepo.Setup(r => r.ExistsByCodeAsync(It.IsAny<Identifier>())).ReturnsAsync(false);
            _mockFactory.Setup(f => f.Create(It.IsAny<Identifier>(), It.IsAny<string>(), It.IsAny<ResourceType>(), It.IsAny<int?>(), It.IsAny<int?>(), It.IsAny<double?>(), It.IsAny<string>(), It.IsAny<ResourceStatus>(), It.IsAny<int>(), It.IsAny<IDictionary<string, int>>(), It.IsAny<IEnumerable<OperationalWindow>>()))
                        .Returns(domain);
            _mockQualificationRepo.Setup(r => r.ExistsByCodeAsync(It.IsAny<Identifier>())).ReturnsAsync(true);

            var result = await _service.CreateAsync(dto);

            Assert.NotNull(result);
            Assert.Equal(code.Value, result.Code);
            _mockRepo.Verify(r => r.AddAsync(domain), Times.Once);
            _mockUnitOfWork.Verify(u => u.CompleteAsync(), Times.Once);
        }

        [Fact]
        public async Task CreateAsync_WithInvalidQualification_ShouldThrowArgumentException()
        {
            var dto = new NewPhysicalResourceDTO
            {
                Description = "Test Crane",
                Type = "CRANE",
                ContainersPerHour = 50,
                SetupTimeMinutes = 5,
                RequiredStaff = new Dictionary<string, int> { { "INVALID1234567", 1 } }
            };

            _mockRepo.Setup(r => r.GetLastResourceIdAsync()).ReturnsAsync((Identifier)null);
            _mockRepo.Setup(r => r.ExistsByCodeAsync(It.IsAny<Identifier>())).ReturnsAsync(false);
            _mockQualificationRepo.Setup(r => r.ExistsByCodeAsync(It.IsAny<Identifier>())).ReturnsAsync(false);

            await Assert.ThrowsAsync<ArgumentException>(() => _service.CreateAsync(dto));
        }

        [Fact]
        public async Task UpdateAsync_WithValidDTO_ShouldUpdateResource()
        {
            var code = "RES0000001";
            var existingResource = new PhysicalResource(new Identifier(code), "Old Desc", ResourceType.STS_CRANE, 100, null, null, "Dock A", ResourceStatus.ACTIVE, 60, new Dictionary<string, int> { { "QUA0000001", 1 } }, new List<OperationalWindow> { new OperationalWindow(DayOfWeek.Monday, TimeSpan.FromHours(8), TimeSpan.FromHours(16)) });
            var updateDto = new UpdatePhysicalResourceDTO
            {
                Description = "New Desc",
                Status = "ACTIVE",
                SetupTimeMinutes = 10,
                AssignedArea = "Dock B",
                ContainersPerHour = 120,
                RequiredStaff = new Dictionary<string, int> { { "QUA0000001", 2 } },
                OperationalWindows = new List<OperationalWindowDTO> { new OperationalWindowDTO { Day = "Tuesday", StartTime = "09:00", EndTime = "17:00" } }
            };

            _mockRepo.Setup(r => r.GetByCodeAsync(It.IsAny<Identifier>())).ReturnsAsync(existingResource);
            _mockQualificationRepo.Setup(r => r.ExistsByCodeAsync(It.IsAny<Identifier>())).ReturnsAsync(true);

            var result = await _service.UpdateAsync(code, updateDto);

            Assert.NotNull(result);
            Assert.Equal(updateDto.Description, result.Description);
            Assert.Equal(updateDto.ContainersPerHour, result.ContainersPerHour);
            Assert.True(result.RequiredStaff.ContainsKey("QUA0000001"));
            Assert.Equal(2, result.RequiredStaff["QUA0000001"]);
            _mockRepo.Verify(r => r.Update(existingResource), Times.Once);
            _mockUnitOfWork.Verify(u => u.CompleteAsync(), Times.Once);
        }

        [Fact]
        public async Task UpdateAsync_WithStatusChange_ShouldCreateStatusHistory()
        {
            var code = "RES0000001";
            var existingResource = new PhysicalResource(new Identifier(code), "Crane", ResourceType.STS_CRANE, 100, null, null, null, ResourceStatus.ACTIVE, 0, null, null);
            var updateDto = new UpdatePhysicalResourceDTO
            {
                Description = "Updated Crane",
                Status = "MAINTENANCE",
                SetupTimeMinutes = 5,
                ContainersPerHour = 100,
                StatusChangeReason = "Maintenance scheduled"
            };

            _mockRepo.Setup(r => r.GetByCodeAsync(It.IsAny<Identifier>())).ReturnsAsync(existingResource);
            _mockHistoryRepo.Setup(r => r.GetLastHistoryIdAsync()).ReturnsAsync((Identifier)null);

            var result = await _service.UpdateAsync(code, updateDto);

            Assert.NotNull(result);
            Assert.Equal(updateDto.Description, result.Description);
            Assert.Equal("MAINTENANCE", result.Status);
            _mockHistoryRepo.Verify(r => r.AddAsync(It.IsAny<Domain.Model.Resource.ResourceStatusHistory>()), Times.Once);
        }

        [Fact]
        public async Task UpdateAsync_WithStatusChangeButNoReason_ShouldThrowArgumentException()
        {
            var code = "RES0000001";
            var existingResource = new PhysicalResource(new Identifier(code), "Crane", ResourceType.STS_CRANE, 100, null, null, null, ResourceStatus.ACTIVE, 0, null, null);
            var updateDto = new UpdatePhysicalResourceDTO
            {
                Description = "Updated Crane",
                Status = "INACTIVE",
                SetupTimeMinutes = 5,
                ContainersPerHour = 100,
                StatusChangeReason = null
            };

            _mockRepo.Setup(r => r.GetByCodeAsync(It.IsAny<Identifier>())).ReturnsAsync(existingResource);

            await Assert.ThrowsAsync<ArgumentException>(() => _service.UpdateAsync(code, updateDto));
        }

        [Fact]
        public async Task ChangeStatusAsync_WithValidStatus_ShouldUpdateStatus()
        {
            var code = "RES0000001";
            var existingResource = new PhysicalResource(new Identifier(code), "Crane", ResourceType.STS_CRANE, 100, null, null, null, ResourceStatus.ACTIVE, 0, null, null);

            _mockRepo.Setup(r => r.GetByCodeAsync(It.IsAny<Identifier>())).ReturnsAsync(existingResource);
            _mockHistoryRepo.Setup(r => r.GetLastHistoryIdAsync()).ReturnsAsync((Identifier)null);

            var result = await _service.ChangeStatusAsync(code, "INACTIVE", "Maintenance");

            Assert.True(result);
            _mockRepo.Verify(r => r.Update(existingResource), Times.Once);
            _mockUnitOfWork.Verify(u => u.CompleteAsync(), Times.Once);
        }

        [Fact]
        public async Task GetByCodeAsync_WithExistingCode_ShouldReturnDTO()
        {
            var code = "RES0000001";
            var domain = new PhysicalResource(new Identifier(code), "Crane", ResourceType.STS_CRANE, 100, null, null, null, ResourceStatus.ACTIVE, 0, null, null);

            _mockRepo.Setup(r => r.GetByCodeAsync(It.IsAny<Identifier>())).ReturnsAsync(domain);

            var result = await _service.GetByCodeAsync(code);

            Assert.NotNull(result);
            Assert.Equal(code, result.Code);
        }

        [Fact]
        public async Task GetByCodeAsync_WithNonExistentCode_ShouldReturnNull()
        {
            var code = "RES0000001";

            _mockRepo.Setup(r => r.GetByCodeAsync(It.IsAny<Identifier>())).ReturnsAsync((Domain.Model.Resource.PhysicalResource)null);

            var result = await _service.GetByCodeAsync(code);

            Assert.Null(result);
        }

        [Fact]
        public async Task SearchAsync_WithFilters_ShouldReturnFilteredResults()
        {
            var code = "RES0000001";
            var domain = new PhysicalResource(new Identifier(code), "Crane", ResourceType.STS_CRANE, 100, null, null, null, ResourceStatus.ACTIVE, 0, null, null);

            _mockRepo.Setup(r => r.SearchAsync(It.IsAny<string>(), It.IsAny<string>(), It.IsAny<ResourceType?>(), It.IsAny<ResourceStatus?>()))
                     .ReturnsAsync(new List<Domain.Model.Resource.PhysicalResource> { domain });

            var result = await _service.SearchAsync(code, null, null, null);

            Assert.Single(result);
            Assert.Equal(code, result.First().Code);
        }
    }
}
*/