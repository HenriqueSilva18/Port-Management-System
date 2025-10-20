using Microsoft.EntityFrameworkCore;

using Application.Services;
using Application.Services.Dock;
using Application.Services.StorageArea;
using Application.Services.Vessel;
using Application.Services.ShippingAgent;        // +++

using DataModel.Repository;
using DataModel.Repository.Dock;
using DataModel.Repository.StorageArea;
using DataModel.Repository.Vessel;
using DataModel.Repository.ShippingAgent;       // +++

using DataModel.Mapper;
using DataModel.Mapper.Dock;
using DataModel.Mapper.Vessel;
using DataModel.Mapper.ShippingAgent;           // +++

using DataModel.UnitOfWork;

using Domain.Factory;
using Domain.Factory.Dock;
using Domain.Factory.Vessel;
using Domain.Factory.StorageArea;
// Se as factories de shipping agent estiverem num sub-namespace, ativa esta linha:
using Domain.Factory.ShippingAgent;             // (opcional, só se existirem aqui)

using Domain.IRepository;
using Domain.IRepository.Dock;
using Domain.IRepository.StorageArea;
using Domain.IRepository.Vessel;
// Se as interfaces de repo de shipping agent estiverem num sub-namespace, ativa esta:
using Domain.IRepository.ShippingAgent;         // (opcional, só se as puseste aqui)

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();

builder.Services.AddDbContext<AbsanteeContext>(opt =>
    opt.UseSqlite(Host.CreateApplicationBuilder().Configuration.GetConnectionString("AbsanteeDatabase"))
);

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// StorageArea
builder.Services.AddScoped<IStorageAreaRepository, StorageAreaRepository>();
builder.Services.AddScoped<IStorageAreaFactory, StorageAreaFactory>();
builder.Services.AddScoped<IStorageAreaService, StorageAreaService>();

// VesselType
builder.Services.AddScoped<IVesselTypeRepository, VesselTypeRepository>();
builder.Services.AddScoped<IVesselTypeFactory, VesselTypeFactory>();
builder.Services.AddTransient<VesselTypeMapper>();
builder.Services.AddScoped<VesselTypeService>();

// VesselRecord
builder.Services.AddScoped<IVesselRecordRepository, VesselRecordRepository>();
builder.Services.AddScoped<IVesselRecordFactory, VesselRecordFactory>();
builder.Services.AddTransient<VesselRecordMapper>();
builder.Services.AddScoped<VesselRecordService>();

// Dock
builder.Services.AddScoped<IDockRepository, DockRepository>();
builder.Services.AddScoped<IDockFactory, DockFactory>();
builder.Services.AddTransient<DockMapper>();
builder.Services.AddScoped<DockService>();

// ========== ShippingAgent: Representative ==========
builder.Services.AddScoped<IRepresentativeRepository, RepresentativeRepository>();
builder.Services.AddScoped<IRepresentativeFactory, RepresentativeFactory>();
builder.Services.AddTransient<RepresentativeMapper>();
builder.Services.AddScoped<RepresentativeService>();

// ========== ShippingAgent: Organization ==========
builder.Services.AddScoped<IOrganizationRepository, OrganizationRepository>();
builder.Services.AddScoped<IOrganizationFactory, OrganizationFactory>();
builder.Services.AddTransient<OrganizationMapper>();
builder.Services.AddScoped<OrganizationService>();

// UoW (regista só 1 vez)
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseAuthorization();
app.MapControllers();
app.Run();

public partial class Program { }
