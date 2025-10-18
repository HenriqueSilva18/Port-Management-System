namespace DataModel.Repository;

using DataModel.Model;
using DataModel.Model.Vessel;
using DataModel.Model.Dock;
using Microsoft.EntityFrameworkCore;

using Microsoft.Extensions.Configuration;

public class AbsanteeContext : DbContext
{
	protected readonly IConfiguration Configuration;

	//public AbsanteeContext() {}
	public AbsanteeContext(DbContextOptions<AbsanteeContext> options)
		: base(options)
	{
		Database.EnsureCreated();
	}

	public virtual DbSet<ColaboratorDataModel> Colaborators { get; set; } = null!;
	public virtual DbSet<AddressDataModel> Address { get; set; } = null!;
	public DbSet<StorageAreaDataModel> StorageAreas { get; set; }
	public virtual DbSet<VesselTypeDataModel> VesselTypes { get; set; }
	public virtual DbSet<VesselRecordDataModel> VesselRecords { get; set; }
	public virtual DbSet<DockDataModel> Docks { get; set; }


	protected override void OnModelCreating(ModelBuilder modelBuilder)
	{

		modelBuilder.Entity<DockDataModel>()
			.HasMany(d => d.AvailableVesselTypes) // Dock has many VesselTypes
			.WithMany() // A VesselType can be in many Docks (implicitly)
			// Specify the name for the automatically created join table
			.UsingEntity("DockAvailableVesselTypes");
		
		// necessário se Domain.Model.Colaborator fosse usado para persistência, e se pretendesse que os atributos/propriedades fossem privadas

		// var property = typeof(Colaborator).GetProperty("Name", BindingFlags.NonPublic | BindingFlags.Instance);
		// if (property != null)
		// 	modelBuilder.Entity<Colaborator>()
		// 		.Property("_strName")
		// 		.HasColumnName("Name");

		// modelBuilder.Entity<Colaborator>()
        // 	.HasKey(c => c.Id);
			
		// modelBuilder.Entity<Colaborator>()
        // 	.HasKey(c => c.Email);

	}
}