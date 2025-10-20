namespace DataModel.Repository;

using DataModel.Model;
using DataModel.Model.Vessel;
using DataModel.Model.Dock;
using DataModel.Model.ShippingAgent;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

public class AbsanteeContext : DbContext
{
    protected readonly IConfiguration Configuration;

    public AbsanteeContext(DbContextOptions<AbsanteeContext> options)
        : base(options)
    {
        Database.EnsureCreated();
    }

    public DbSet<StorageAreaDataModel> StorageAreas { get; set; }
    public virtual DbSet<VesselTypeDataModel> VesselTypes { get; set; }
    public virtual DbSet<VesselRecordDataModel> VesselRecords { get; set; }
    public virtual DbSet<DockDataModel> Docks { get; set; }
    public virtual DbSet<OrganizationDataModel> Organizations { get; set; }
    public virtual DbSet<RepresentativeDataModel> Representatives { get; set; }
    public virtual DbSet<AddressDataModel> Addresses { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Dock <-> VesselType (many-to-many)
        modelBuilder.Entity<DockDataModel>()
            .HasMany(d => d.AvailableVesselTypes)
            .WithMany()
            .UsingEntity("DockAvailableVesselTypes");

        // Address
        modelBuilder.Entity<AddressDataModel>(b =>
        {
            b.ToTable("Addresses");
            b.HasKey(a => a.Id);
            b.Property(a => a.Street).HasMaxLength(200);
            b.Property(a => a.City).HasMaxLength(100);
            b.Property(a => a.PostalCode).HasMaxLength(20);
            b.Property(a => a.Country).HasMaxLength(100);
        });

        // Organization — usa Identifier como PK (deixa assim caso não tenhas 'Id' na classe)
        modelBuilder.Entity<OrganizationDataModel>(b =>
        {
            b.ToTable("Organizations");
            b.HasKey(o => o.Identifier);

            b.Property(o => o.Identifier).HasMaxLength(100).IsRequired();
            b.Property(o => o.LegalName).HasMaxLength(200).IsRequired();
            b.Property(o => o.AlternativeName).HasMaxLength(200);
            b.Property(o => o.TaxNumber).HasMaxLength(50).IsRequired();
            b.Property(o => o.Street).HasMaxLength(200);
            b.Property(o => o.PostalCode).HasMaxLength(20);

            // 1:1 Address — FK explícita em Organization.AddressId
            b.HasOne(o => o.Address)
             .WithOne()
             .HasForeignKey<OrganizationDataModel>(o => o.AddressId)
             .OnDelete(DeleteBehavior.Cascade);
        });

        // Organization (1) -> Representatives (N)
        modelBuilder.Entity<OrganizationDataModel>()
            .HasMany(o => o.Representatives)
            .WithOne(r => r.Organization)
            .HasForeignKey(r => r.OrganizationId) // string que referencia Organization.Identifier
            .OnDelete(DeleteBehavior.Cascade);

        // Representative — usa CitizenId como PK (não assumimos propriedade Id)
        modelBuilder.Entity<RepresentativeDataModel>(b =>
        {
            b.ToTable("Representatives");
            b.HasKey(r => r.CitizenId);

            b.Property(r => r.CitizenId).HasMaxLength(60).IsRequired();
            b.Property(r => r.Name).HasMaxLength(150).IsRequired();
            b.Property(r => r.Nationality).HasMaxLength(80).IsRequired();
            b.Property(r => r.Email).HasMaxLength(150).IsRequired();
            b.Property(r => r.Phone).HasMaxLength(50).IsRequired();
            b.Property(r => r.OrganizationId).HasMaxLength(100).IsRequired(); // mesmo tamanho de Organization.Identifier
        });
    }
}
