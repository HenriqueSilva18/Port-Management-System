using DataModel.Configuration.Resource;
using DataModel.Model.Resource;

namespace DataModel.Repository;

using DataModel.Model;
using DataModel.Model.Vessel;
using DataModel.Model.Dock;
using DataModel.Model.User;
using DataModel.Model.ShippingAgent;
using DataModel.Model.CargoManifest;
using DataModel.Model.VisitNotification;
using DataModel.Configuration.CargoManifest;
using DataModel.Configuration.VisitNotification;
using DataModel.Configuration.Qualification;
using DataModel.Model.Qualification;
using DataModel.Model.HumanResource;
using DataModel.Model.Visualization;
using DataModel.Model.ComplementaryTaskCategory;
// using DataModel.Model.PrivacyPolicy;



using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using System.Reflection;

public class PiraeusPortContext : DbContext, IPiraeusPortContext
{
    protected readonly IConfiguration Configuration;

    public PiraeusPortContext(DbContextOptions<PiraeusPortContext> options)
        : base(options)
    {
        // Database.EnsureCreated();
    }

    public virtual DbSet<StaffMemberDataModel> StaffMembers { get; set; }
    public virtual DbSet<StaffMemberOperationalWindowDataModel> StaffMemberOperationalWindows { get; set; }
    public DbSet<StorageAreaDataModel> StorageAreas { get; set; }
    public DbSet<ApplicationUser> ApplicationUsers { get; set; }
    public virtual DbSet<VesselTypeDataModel> VesselTypes { get; set; }
    public virtual DbSet<VesselRecordDataModel> VesselRecords { get; set; }
    public virtual DbSet<DockDataModel> Docks { get; set; }
    public virtual DbSet<OrganizationDataModel> Organizations { get; set; }
    public virtual DbSet<RepresentativeDataModel> Representatives { get; set; }
    public virtual DbSet<AddressDataModel> Addresses { get; set; }
    public virtual DbSet<ManifestDataModel> Manifests { get; set; }
    public virtual DbSet<ManifestEntryDataModel> ManifestEntries { get; set; }
    public virtual DbSet<NotificationDataModel> Notifications { get; set; }
    public virtual DbSet<VisitExecutionDataModel> VisitExecutions { get; set; }
    public virtual DbSet<SafetyOfficerDataModel> SafetyOfficers { get; set; }
    public virtual DbSet<DecisionLogEntryDataModel> DecisionLog { get; set; }
    public virtual DbSet<QualificationDataModel> Qualifications { get; set; }
    public virtual DbSet<PhysicalResourceDataModel> PhysicalResources { get; set; }
    public virtual DbSet<PhysicalResourceOperationalWindowDataModel> PhysicalResourceOperationalWindows { get; set; }
    public virtual DbSet<PhysicalResourceRequiredStaffDataModel> PhysicalResourceRequiredStaff { get; set; }
    public virtual DbSet<ResourceStatusHistoryDataModel> ResourceStatusHistories { get; set; }
    public virtual DbSet<TextureDataModel> Textures { get; set; }
    
    // Complementary Task Categories (US 4.1.14)
    public virtual DbSet<ComplementaryTaskCategoryDataModel> ComplementaryTaskCategories { get; set; }
    
    // Privacy Policy
    // public virtual DbSet<PrivacyPolicyDataModel> PrivacyPolicies { get; set; }
    // public virtual DbSet<UserPolicyAcceptanceDataModel> UserPolicyAcceptances { get; set; }

    // Complementary Tasks
    // public virtual DbSet<ComplementaryTaskDataModel> ComplementaryTasks { get; set; }
    // public virtual DbSet<ComplementaryTaskCategoryDataModel> ComplementaryTaskCategories { get; set; }


    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Aplicação de configurações
        modelBuilder.ApplyConfigurationsFromAssembly(Assembly.GetExecutingAssembly());

        modelBuilder.ApplyConfiguration(new ManifestEntityTypeConfiguration());
        modelBuilder.ApplyConfiguration(new ManifestEntryEntityTypeConfiguration());
        modelBuilder.ApplyConfiguration(new NotificationEntityTypeConfiguration());
        modelBuilder.ApplyConfiguration(new VisitExecutionEntityTypeConfiguration());
        modelBuilder.ApplyConfiguration(new DecisionLogEntryEntityTypeConfiguration());
        modelBuilder.ApplyConfiguration(new QualificationEntityTypeConfiguration());
        //modelBuilder.ApplyConfiguration(new PhysicalResourceEntityTypeConfiguration());

        // =========================================================================
        // STAFFMEMBERDATAMODEL
        // =========================================================================
        modelBuilder.Entity<StaffMemberDataModel>(b =>
        {
            b.ToTable("StaffMembers");

            // PK
            b.HasKey(s => s.MecanographicNumber);

           
            b.Property(s => s.MecanographicNumber)
                .HasMaxLength(50)
                .IsRequired();

            b.Property(s => s.Name)
                .HasMaxLength(150)
                .IsRequired();

            b.Property(s => s.Email)
                .HasMaxLength(150)
                .IsRequired();

            b.Property(s => s.Phone)
                .HasMaxLength(50)
                .IsRequired();

            // CurrentStatus é string no DataModel → não precisa de HasConversion
            b.Property(s => s.CurrentStatus)
                .HasMaxLength(50)
                .IsRequired();

            // Many-to-Many com join table
            b.HasMany(s => s.Qualifications)
             .WithMany(q => q.StaffMembers)
             .UsingEntity(j => j.ToTable("StaffMemberQualifications"));
        });

        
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
            .HasForeignKey(r => r.OrganizationId)
            .OnDelete(DeleteBehavior.Cascade);

        // Representative — usa CitizenId como PK
        modelBuilder.Entity<RepresentativeDataModel>(b =>
        {
            b.ToTable("Representatives");
            b.HasKey(r => r.CitizenId);

            b.Property(r => r.CitizenId).HasMaxLength(60).IsRequired();
            b.Property(r => r.Name).HasMaxLength(150).IsRequired();
            b.Property(r => r.Nationality).HasMaxLength(80).IsRequired();
            b.Property(r => r.Email).HasMaxLength(150).IsRequired();
            b.Property(r => r.Phone).HasMaxLength(50).IsRequired();
            b.Property(r => r.OrganizationId).HasMaxLength(100).IsRequired();
        });
        
        // PhysicalResource
        modelBuilder.Entity<PhysicalResourceDataModel>(entity =>
        {
            entity.ToTable("PhysicalResource");
            entity.HasKey(e => e.Code);
        });

        // RequiredStaff
        modelBuilder.Entity<PhysicalResourceRequiredStaffDataModel>(entity =>
        {
            entity.ToTable("PhysicalResourceRequiredStaff");

            entity.HasKey(e => e.Id);

            entity.HasOne(e => e.Resource)
                .WithMany(r => r.RequiredStaff)
                .HasForeignKey(e => e.ResourceCode)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // OperationalWindows
        modelBuilder.Entity<PhysicalResourceOperationalWindowDataModel>(entity =>
        {
            entity.ToTable("PhysicalResourceOperationalWindow");

            entity.HasKey(e => e.Id);

            entity.HasOne(e => e.Resource)
                .WithMany(r => r.OperationalWindows)
                .HasForeignKey(e => e.ResourceCode)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // StaffMemberOperationalWindows
        modelBuilder.Entity<StaffMemberOperationalWindowDataModel>(entity =>
        {
            entity.ToTable("StaffMemberOperationalWindow");

            entity.HasKey(e => e.Id);

            entity.HasOne(e => e.StaffMember)
                .WithMany(s => s.OperationalWindows)
                .HasForeignKey(e => e.StaffMecanographicNumber)
                .OnDelete(DeleteBehavior.Cascade);
        });
        
        modelBuilder.Entity<ApplicationUser>(entity =>
        {
            entity.Property(e => e.Role)
                .HasConversion<string>(); 

            entity.Property(e => e.Status)
                .HasConversion<string>();
        });

        // Complementary Task Categories (US 4.1.14)
        modelBuilder.Entity<ComplementaryTaskCategoryDataModel>(entity =>
        {
            entity.ToTable("ComplementaryTaskCategories");
            entity.HasKey(e => e.Code);
            entity.Property(e => e.Code).HasMaxLength(10).IsRequired();
            entity.Property(e => e.Name).HasMaxLength(100).IsRequired();
            entity.Property(e => e.Description).HasMaxLength(500);
            entity.Property(e => e.DefaultDurationMinutes);

            // Seed data with example categories
            entity.HasData(
                new ComplementaryTaskCategoryDataModel { Code = "CTC001", Name = "Onboard Security Check", Description = "Security inspection of vessel and cargo areas", DefaultDurationMinutes = 60 },
                new ComplementaryTaskCategoryDataModel { Code = "CTC002", Name = "Customs Inspection", Description = "Official customs verification and documentation check", DefaultDurationMinutes = 120 },
                new ComplementaryTaskCategoryDataModel { Code = "CTC003", Name = "Hull Repair", Description = "Maintenance and repair of vessel hull", DefaultDurationMinutes = 240 },
                new ComplementaryTaskCategoryDataModel { Code = "CTC004", Name = "Equipment Calibration", Description = "Calibration of navigation and safety equipment", DefaultDurationMinutes = 90 },
                new ComplementaryTaskCategoryDataModel { Code = "CTC005", Name = "Deck Cleaning", Description = "Cleaning and maintenance of deck areas", DefaultDurationMinutes = 45 },
                new ComplementaryTaskCategoryDataModel { Code = "CTC006", Name = "Waste Removal", Description = "Collection and disposal of vessel waste", DefaultDurationMinutes = 30 }
            );
        });

        /*
        modelBuilder.Entity<ComplementaryTaskDataModel>(entity =>
        {
            entity.ToTable("ComplementaryTasks");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Responsible).HasMaxLength(100).IsRequired();
            entity.Property(e => e.Status).HasMaxLength(20).IsRequired();
            entity.Property(e => e.Impact).HasMaxLength(20).IsRequired();
        });

        modelBuilder.Entity<ComplementaryTaskCategoryDataModel>(entity =>
        {
            entity.ToTable("ComplementaryTaskCategories");
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Name).HasMaxLength(100).IsRequired();

            entity.HasData(
                new ComplementaryTaskCategoryDataModel { Id = "11111111-1111-1111-1111-111111111111", Name = "Cleaning" },
                new ComplementaryTaskCategoryDataModel { Id = "22222222-2222-2222-2222-222222222222", Name = "Maintenance" },
                new ComplementaryTaskCategoryDataModel { Id = "33333333-3333-3333-3333-333333333333", Name = "Inspection" },
                new ComplementaryTaskCategoryDataModel { Id = "44444444-4444-4444-4444-444444444444", Name = "Fuelling" },
                new ComplementaryTaskCategoryDataModel { Id = "55555555-5555-5555-5555-555555555555", Name = "Security" }
            );
        });
        */
        
    }
}
