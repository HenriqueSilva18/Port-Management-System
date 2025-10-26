using Microsoft.EntityFrameworkCore;

using Application.Services;
using Application.Services.Dock;
using Application.Services.StorageArea;
using Application.Services.Vessel;
using Application.Services.ShippingAgent;
using Application.Services.CargoManifest;
using Application.Services.VisitNotification;
using Application.Services.HumanResource; // <-- NOVO

using DataModel.Repository;
using DataModel.Repository.Dock;
using DataModel.Repository.StorageArea;
using DataModel.Repository.Vessel;
using DataModel.Repository.ShippingAgent;
using DataModel.Repository.CargoManifest;
using DataModel.Repository.VisitNotification;
using DataModel.Repository.HumanResource; // <-- NOVO

using DataModel.Mapper;
using DataModel.Mapper.Dock;
using DataModel.Mapper.Vessel;
using DataModel.Mapper.ShippingAgent;
using DataModel.Mapper.CargoManifest;
using DataModel.Mapper.VisitNotification;
using DataModel.Mapper.HumanResource; // <-- NOVO

using DataModel.UnitOfWork;

using Domain.Factory;
using Domain.Factory.Dock;
using Domain.Factory.Vessel;
using Domain.Factory.StorageArea;
using Domain.Factory.ShippingAgent;
using Domain.Factory.CargoManifest;
using Domain.Factory.VisitNotification;
using Domain.Factory.HumanResource; // <-- NOVO

using Domain.IRepository.Qualification;
using Domain.Factory.Qualification;
using DataModel.Repository.Qualification;
using Application.Services.Qualification;
using Application.Services.Resource;
using DataModel.Mapper.Qualification;

using Domain.IRepository;
using Domain.IRepository.Dock;
using Domain.IRepository.StorageArea;
using Domain.IRepository.Vessel;
using Domain.IRepository.ShippingAgent;
using Domain.IRepository.CargoManifest;
using Domain.IRepository.VisitNotification;
using Domain.IRepository.HumanResource; // <-- NOVO

using Application.Utils;
using DataModel.Mapper.Resource;
using DataModel.Repository.Resource;
using Domain.Factory.Resource;
using Domain.IRepository.Resource;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();

var isIntegrationTest = builder.Configuration.GetValue<bool?>("IsIntegrationTest");
var connectionString = builder.Configuration.GetConnectionString("PiraeusPortDatabase");

if (isIntegrationTest != true)
{
    if (!string.IsNullOrEmpty(connectionString))
    {
        builder.Services.AddDbContext<PiraeusPortContext>(opt =>
            opt.UseMySql(connectionString, ServerVersion.AutoDetect(connectionString))
        );
    }
    else
    {
        Console.WriteLine("Aviso: Connection string 'PiraeusPortDatabase' não encontrada. A saltar o registo do DbContext de MySQL.");
    }
}

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// ---------------- StorageArea ----------------
builder.Services.AddScoped<IStorageAreaRepository, StorageAreaRepository>();
builder.Services.AddScoped<IStorageAreaFactory, StorageAreaFactory>();
builder.Services.AddScoped<IStorageAreaService, StorageAreaService>();

// ========== Vessel: VesselType ==========
builder.Services.AddScoped<IVesselTypeRepository, VesselTypeRepository>();
builder.Services.AddScoped<IVesselTypeFactory, VesselTypeFactory>();
builder.Services.AddTransient<VesselTypeMapper>();
builder.Services.AddScoped<VesselTypeService>();                 
builder.Services.AddScoped<IVesselTypeService, VesselTypeService>(); 

// ---------------- VesselRecord ----------------
builder.Services.AddScoped<IVesselRecordRepository, VesselRecordRepository>();
builder.Services.AddScoped<IVesselRecordFactory, VesselRecordFactory>();
builder.Services.AddTransient<VesselRecordMapper>();
builder.Services.AddScoped<VesselRecordService>();

// ========== Dock ==========
builder.Services.AddScoped<IDockRepository, DockRepository>();
builder.Services.AddScoped<IDockFactory, DockFactory>();
builder.Services.AddTransient<DockMapper>();
builder.Services.AddScoped<IDockService, DockService>();

// ========== ShippingAgent: Representative ==========
builder.Services.AddScoped<IRepresentativeRepository, RepresentativeRepository>();
builder.Services.AddScoped<IRepresentativeFactory, RepresentativeFactory>();
builder.Services.AddTransient<RepresentativeMapper>();
builder.Services.AddScoped<IRepresentativeService, RepresentativeService>(); 
builder.Services.AddScoped<RepresentativeService>();                         

// ========== ShippingAgent: Organization ==========
builder.Services.AddScoped<IOrganizationRepository, OrganizationRepository>();
builder.Services.AddScoped<IOrganizationFactory, OrganizationFactory>();
builder.Services.AddTransient<OrganizationMapper>();
builder.Services.AddScoped<OrganizationService>();                           

// ========== CargoManifest ==========
builder.Services.AddScoped<IManifestRepository, ManifestRepository>();
builder.Services.AddScoped<IManifestEntryRepository, ManifestEntryRepository>();
builder.Services.AddScoped<IManifestFactory, ManifestFactory>();
builder.Services.AddScoped<IManifestEntryFactory, ManifestEntryFactory>();
builder.Services.AddTransient<ManifestMapper>();
builder.Services.AddTransient<ManifestEntryMapper>();
builder.Services.AddScoped<IManifestService, ManifestService>();

// ========== VisitNotification Aggregate ==========
builder.Services.AddScoped<INotificationRepository, NotificationRepository>();
builder.Services.AddScoped<INotificationFactory, NotificationFactory>();
builder.Services.AddTransient<NotificationMapper>();
builder.Services.AddTransient<SafetyOfficerMapper>();
builder.Services.AddTransient<DecisionLogEntryMapper>();
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<ISafetyOfficerRepository, SafetyOfficerRepository>();

// ========== Qualification Aggregate ==========
builder.Services.AddScoped<IQualificationFactory, Domain.Factory.Qualification.QualificationFactory>();
builder.Services.AddScoped<Domain.IRepository.Qualification.IQualificationRepository, DataModel.Repository.Qualification.QualificationRepository>();
builder.Services.AddTransient<DataModel.Mapper.Qualification.QualificationMapper>(); 
builder.Services.AddScoped<Application.Services.Qualification.IQualificationService, Application.Services.Qualification.QualificationService>();

// ========== HumanResource: StaffMember Aggregate (NOVA SEÇÃO) ==========
builder.Services.AddScoped<IStaffMemberRepository, StaffMemberRepository>();
builder.Services.AddScoped<IStaffMemberFactory, StaffMemberFactory>();
builder.Services.AddTransient<StaffMemberMapper>();
builder.Services.AddScoped<IStaffMemberService, StaffMemberService>();

// ========== PhysicalResource ==========
builder.Services.AddScoped<IPhysicalResourceRepository, PhysicalResourceRepository>();
builder.Services.AddScoped<IPhysicalResourceFactory, PhysicalResourceFactory>();
builder.Services.AddTransient<PhysicalResourceMapper>();
builder.Services.AddScoped<IPhysicalResourceService, PhysicalResourceService>();

// ========== PhysicalResource History ==========
builder.Services.AddScoped<IResourceStatusHistoryRepository, ResourceStatusHistoryRepository>();
builder.Services.AddTransient<ResourceStatusHistoryMapper>();

// UoW (regista só 1 vez)
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();

var app = builder.Build();


if (/* app.Environment.IsDevelopment() */ true)
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseAuthorization();
app.MapControllers();
app.Run();

public partial class Program { }