using Domain.Model.StorageArea;
using Domain.Factory.StorageArea;
using Domain.Model.Shared;

namespace Domain.Tests.StorageAreaTests
{
    public class StorageAreaTests
    {
        private readonly StorageAreaFactory _factory = new();

        [Fact]
        public void NewStorageArea_ShouldInitializeCorrectly()
        {
            var id = new Identifier("STO0000001");
            var sa = _factory.NewStorageArea(id, "Warehouse A", "Zone A", "Warehouse", 100);

            Assert.Equal("STO0000001", sa.Id.Value);
            Assert.Equal(0, sa.CurrentOccupancyTEUs);
            Assert.Equal(100, sa.MaximumCapacityTEUs);
            Assert.Equal("Warehouse A", sa.Name);
            Assert.Equal(StorageAreaType.Warehouse, sa.Type);
        }

        [Fact]
        public void UpdateOccupancy_ShouldRejectInvalidValues()
        {
            var id = new Identifier("STO0000002");
            var sa = _factory.NewStorageArea(id, "Yard 1", "North", "Yard", 50);

            Assert.True(sa.UpdateOccupancy(30)); // válido
            Assert.False(sa.UpdateOccupancy(-10)); // negativo
            Assert.False(sa.UpdateOccupancy(60)); // > capacidade
        }

        [Fact]
        public void UpdateCapacity_ShouldFailIfBelowCurrentOccupancy()
        {
            var id = new Identifier("STO0000003");
            var sa = _factory.NewStorageArea(id, "Yard 2", "South", "Yard", 100);

            sa.UpdateOccupancy(80);
            Assert.False(sa.UpdateCapacity(50)); // menor que ocupação
            Assert.True(sa.UpdateCapacity(120)); // válido
        }

        [Fact]
        public void AddServedDock_ShouldAvoidDuplicates()
        {
            var id = new Identifier("STO0000004");
            var sa = _factory.NewStorageArea(id, "Yard 3", "East", "Yard", 100);
            var dockId = new Identifier("DOC0000001");

            Assert.True(sa.AddServedDock(dockId));
            Assert.False(sa.AddServedDock(dockId)); // duplicado
            Assert.Single(sa.ServedDockIds);
        }

        [Fact]
        public void SetDockDistance_ShouldRejectNegativeOrInvalidDocks()
        {
            var id = new Identifier("STO0000005");
            var sa = _factory.NewStorageArea(id, "Yard 4", "West", "Yard", 200);
            var dock = new Identifier("DOC0000002");

            Assert.False(sa.SetDockDistance(dock, -5)); // negativo
            sa.AddServedDock(dock);
            Assert.True(sa.SetDockDistance(dock, 123.4)); // válido
        }

        [Fact]
        public void GetAvailableCapacity_ShouldReturnCorrectValue()
        {
            var id = new Identifier("STO0000006");
            var sa = _factory.NewStorageArea(id, "Yard 5", "Zone 9", "Yard", 100);

            sa.UpdateOccupancy(40);
            Assert.Equal(60, sa.GetAvailableCapacity());
        }

        [Fact]
        public void GetOccupancyPercentage_ShouldCalculateCorrectly()
        {
            var id = new Identifier("STO0000007");
            var sa = _factory.NewStorageArea(id, "Yard 6", "Zone 10", "Yard", 200);

            sa.UpdateOccupancy(50);
            Assert.Equal(25, Math.Round(sa.GetOccupancyPercentage()));
        }
    }
}
