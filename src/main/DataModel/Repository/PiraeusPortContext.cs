namespace DataModel.Repository;

using DataModel.Model;
using DataModel.Model.Vessel;
using DataModel.Model.Dock;
using DataModel.Model.ShippingAgent;
using DataModel.Model.CargoManifest;

using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using System.Reflection;

public class PiraeusPortContext : DbContext
{
    protected readonly IConfiguration Configuration;

    public PiraeusPortContext(DbContextOptions<PiraeusPortContext> options)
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
    public virtual DbSet<ManifestDataModel> Manifests { get; set; }
    public virtual DbSet<ManifestEntryDataModel> ManifestEntries { get; set; }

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

        // Organization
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
        
        // Configuration for the Manifest Aggregate
        modelBuilder.Entity<ManifestDataModel>(b =>
        {
            b.ToTable("Manifests");
            b.HasKey(m => m.Id); // Define the PK

            // Tell EF that the Id is provided by the application (not auto-incremented)
            b.Property(m => m.Id)
                .ValueGeneratedNever()
                .HasMaxLength(60); // Define a max length (e.g., 60)

            b.Property(m => m.NotificationId).HasMaxLength(60).IsRequired();
            b.Property(m => m.Description).HasMaxLength(500); // Example length

            // One-to-Many relationship: Manifest (1) -> ManifestEntries (N)
            b.HasMany(m => m.ManifestEntries)      // One Manifest has many Entries
                .WithOne(e => e.Manifest)            // One Entry has one Manifest
                .HasForeignKey(e => e.ManifestId)    // The FK is in ManifestEntry.ManifestId
                .OnDelete(DeleteBehavior.Cascade);  // If the Manifest is deleted, delete its Entries
        });

        // Configuration for the ManifestEntry Entity
        modelBuilder.Entity<ManifestEntryDataModel>(b =>
        {
            b.ToTable("ManifestEntries");
            b.HasKey(e => e.Id); // Define the PK

            // Tell EF that the Id is provided by the application
            b.Property(e => e.Id)
                .ValueGeneratedNever()
                .HasMaxLength(60); // Define a max length

            b.Property(e => e.ContainerISO).HasMaxLength(11).IsRequired(); // ISO 6346 (4 letters + 7 digits)
            b.Property(e => e.Description).HasMaxLength(500);
        });
        
        // --- End of Manifest Aggregate ---
        
        modelBuilder.ApplyConfigurationsFromAssembly(Assembly.GetExecutingAssembly());
    }
}
