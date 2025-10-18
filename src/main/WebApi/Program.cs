using Microsoft.EntityFrameworkCore;
using Application.Services;
using Application.Services.Dock;
using Application.Services.StorageArea;
using Application.Services.Vessel;
using DataModel.Repository;
using DataModel.Repository.Dock;
using DataModel.Repository.StorageArea;
using DataModel.Mapper;
using DataModel.Mapper.Dock;
using DataModel.Mapper.Vessel;
using DataModel.Repository.Vessel;
using DataModel.UnitOfWork;
using Domain.Factory;
using Domain.Factory.Dock;
using Domain.Factory.Vessel;
using Domain.Factory.StorageArea;
using Domain.IRepository;
using Domain.IRepository.Dock;
using Domain.IRepository.StorageArea;
using Domain.IRepository.Vessel;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();

builder.Services.AddDbContext<AbsanteeContext>(opt =>
    opt.UseSqlite(Host.CreateApplicationBuilder().Configuration.GetConnectionString("AbsanteeDatabase"))
);

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddTransient<IColaboratorRepository, ColaboratorRepository>();
builder.Services.AddTransient<IColaboratorFactory, ColaboratorFactory>();
builder.Services.AddTransient<ColaboratorMapper>();
builder.Services.AddTransient<ColaboratorService>();

builder.Services.AddScoped<IStorageAreaRepository, StorageAreaRepository>();
builder.Services.AddScoped<IStorageAreaFactory, StorageAreaFactory>();
builder.Services.AddScoped<IStorageAreaService, StorageAreaService>();
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();

builder.Services.AddScoped<IVesselTypeRepository, VesselTypeRepository>();
builder.Services.AddScoped<IVesselTypeFactory, VesselTypeFactory>();
builder.Services.AddTransient<VesselTypeMapper>();
builder.Services.AddScoped<VesselTypeService>();
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();

builder.Services.AddScoped<IVesselRecordRepository, VesselRecordRepository>();
builder.Services.AddScoped<IVesselRecordFactory, VesselRecordFactory>();
builder.Services.AddTransient<VesselRecordMapper>();
builder.Services.AddScoped<VesselRecordService>();
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();

builder.Services.AddScoped<IDockRepository, DockRepository>();
builder.Services.AddScoped<IDockFactory, DockFactory>();
builder.Services.AddTransient<DockMapper>();
builder.Services.AddScoped<DockService>();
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