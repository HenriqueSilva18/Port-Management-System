using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Diagnostics;

using Application.Services.Dock;
using Application.Services.StorageArea;
using Application.Services.Vessel;
using Application.Services.ShippingAgent;
using Application.Services.CargoManifest;
using Application.Services.VisitNotification;
using Application.Services.HumanResource;
using Application.Services.Qualification;
using Application.Services.Resource;
using Application.Services.User;
using Application.Services.Email;
using Application.Services.Visualization;
using Application.Services.ComplementaryTaskCategory;
// using Application.Services.PrivacyPolicy;



using WebApi.Authorization;

using DataModel.Repository;
using DataModel.Repository.Dock;
using DataModel.Repository.StorageArea;
using DataModel.Repository.Vessel;
using DataModel.Repository.ShippingAgent;
using DataModel.Repository.CargoManifest;
using DataModel.Repository.VisitNotification;
using DataModel.Repository.HumanResource;
using DataModel.Repository.Qualification;
using DataModel.Repository.Resource;
using DataModel.Repository.ComplementaryTaskCategory;
// using DataModel.Repository.PrivacyPolicy;


using DataModel.Mapper.Dock;
using DataModel.Mapper.Vessel;
using DataModel.Mapper.ShippingAgent;
using DataModel.Mapper.CargoManifest;
using DataModel.Mapper.VisitNotification;
using DataModel.Mapper.HumanResource;
using DataModel.Mapper.Qualification;
using DataModel.Mapper.Resource;

using DataModel.UnitOfWork;
using DataModel.Model.Qualification;

using Domain.Factory.Dock;
using Domain.Factory.Vessel;
using Domain.Factory.StorageArea;
using Domain.Factory.ShippingAgent;
using Domain.Factory.CargoManifest;
using Domain.Factory.VisitNotification;
using Domain.Factory.HumanResource;
using Domain.Factory.Qualification;
using Domain.Factory.Resource;
using Domain.Factory.ComplementaryTaskCategory;
using Domain.IRepository;
using Domain.IRepository.Dock;
using Domain.IRepository.StorageArea;
using Domain.IRepository.Vessel;
using Domain.IRepository.ShippingAgent;
using Domain.IRepository.CargoManifest;
using Domain.IRepository.VisitNotification;
using Domain.IRepository.HumanResource;
using Domain.IRepository.Qualification;
using Domain.IRepository.Resource;
using Domain.IRepository.ComplementaryTaskCategory;
// using Domain.IRepository.PrivacyPolicy;



using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.IdentityModel.Tokens;

using Serilog;


var builder = WebApplication.CreateBuilder(args);

// ============================================
// 2. CONFIGURAR SERILOG
// ============================================
builder.Host.UseSerilog((context, configuration) =>
    configuration.ReadFrom.Configuration(context.Configuration));

// ============================================
// MVC + Swagger
// ============================================
builder.Services.AddControllers()
    .ConfigureApiBehaviorOptions(options =>
    {
        options.SuppressModelStateInvalidFilter = true;
        options.SuppressMapClientErrors = true;
    });

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// ============================================
// Database
// ============================================
var isIntegrationTest = builder.Configuration.GetValue<bool?>("IsIntegrationTest") ?? false;
var connectionString = builder.Configuration.GetConnectionString("PiraeusPortDatabase");

if (isIntegrationTest)
{
    builder.Services.AddDbContext<PiraeusPortContext>(opt =>
        opt.UseInMemoryDatabase("IntegrationTestsDb"));
}
else if (!string.IsNullOrWhiteSpace(connectionString))
{
    builder.Services.AddDbContext<PiraeusPortContext>(opt =>
        opt.UseMySql(connectionString, ServerVersion.AutoDetect(connectionString)));
}
else
{
    builder.Services.AddDbContext<PiraeusPortContext>(opt =>
        opt.UseInMemoryDatabase("FallbackDb"));
}

// Provide DbContext as base type too
builder.Services.AddScoped<DbContext>(sp => sp.GetRequiredService<PiraeusPortContext>());

// ============================================
// UoW / Repos / Factories / Services
// ============================================

builder.Services.AddScoped<IGenericRepository, GenericRepository>();
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();

// StorageArea
builder.Services.AddScoped<IStorageAreaRepository, StorageAreaRepository>();
builder.Services.AddScoped<IStorageAreaFactory, StorageAreaFactory>();
builder.Services.AddScoped<IStorageAreaService, StorageAreaService>();

// VesselType
builder.Services.AddScoped<IVesselTypeRepository, VesselTypeRepository>();
builder.Services.AddScoped<IVesselTypeFactory, VesselTypeFactory>();
builder.Services.AddTransient<VesselTypeMapper>();
builder.Services.AddScoped<IVesselTypeService, VesselTypeService>();

// VesselRecord
builder.Services.AddScoped<IVesselRecordRepository, VesselRecordRepository>();
builder.Services.AddScoped<IVesselRecordFactory, VesselRecordFactory>();
builder.Services.AddTransient<VesselRecordMapper>();
builder.Services.AddScoped<IVesselRecordService, VesselRecordService>();

// Dock
builder.Services.AddScoped<IDockRepository, DockRepository>();
builder.Services.AddScoped<IDockFactory, DockFactory>();
builder.Services.AddTransient<DockMapper>();
builder.Services.AddScoped<IDockService, DockService>();

// ShippingAgent
builder.Services.AddScoped<IRepresentativeRepository, RepresentativeRepository>();
builder.Services.AddScoped<IRepresentativeFactory, RepresentativeFactory>();
builder.Services.AddTransient<RepresentativeMapper>();
builder.Services.AddScoped<IRepresentativeService, RepresentativeService>();

builder.Services.AddScoped<IOrganizationRepository, OrganizationRepository>();
builder.Services.AddScoped<IOrganizationFactory, OrganizationFactory>();
builder.Services.AddTransient<OrganizationMapper>();
builder.Services.AddScoped<OrganizationService>();

// CargoManifest
builder.Services.AddScoped<IManifestRepository, ManifestRepository>();
builder.Services.AddScoped<IManifestEntryRepository, ManifestEntryRepository>();
builder.Services.AddScoped<IManifestFactory, ManifestFactory>();
builder.Services.AddScoped<IManifestEntryFactory, ManifestEntryFactory>();
builder.Services.AddTransient<ManifestMapper>();
builder.Services.AddTransient<ManifestEntryMapper>();
builder.Services.AddScoped<IManifestService, ManifestService>();

// VisitNotification
builder.Services.AddScoped<INotificationRepository, NotificationRepository>();
builder.Services.AddScoped<INotificationFactory, NotificationFactory>();
builder.Services.AddTransient<NotificationMapper>();
builder.Services.AddTransient<SafetyOfficerMapper>();
builder.Services.AddTransient<DecisionLogEntryMapper>();
builder.Services.AddScoped<INotificationService, NotificationService>();

// VisitExecution
builder.Services.AddScoped<IVisitExecutionRepository, VisitExecutionRepository>();
builder.Services.AddScoped<IVisitExecutionFactory, VisitExecutionFactory>();
builder.Services.AddTransient<VisitExecutionMapper>();
builder.Services.AddScoped<IVisitExecutionService, VisitExecutionService>();

// Qualification
builder.Services.AddScoped<IQualificationRepository, QualificationRepository>();
builder.Services.AddScoped<IQualificationFactory, QualificationFactory>();
builder.Services.AddTransient<QualificationMapper>();
builder.Services.AddScoped<IQualificationService, QualificationService>();

// StaffMember
builder.Services.AddScoped<IStaffMemberRepository, StaffMemberRepository>();
builder.Services.AddScoped<IStaffMemberFactory, StaffMemberFactory>();
builder.Services.AddTransient<StaffMemberMapper>();
builder.Services.AddScoped<IStaffMemberService, StaffMemberService>();

builder.Services.AddScoped<ISafetyOfficerRepository, SafetyOfficerRepository>();
builder.Services.AddTransient<SafetyOfficerMapper>();

// Physical Resource
builder.Services.AddScoped<IPhysicalResourceRepository, PhysicalResourceRepository>();
builder.Services.AddScoped<IPhysicalResourceFactory, PhysicalResourceFactory>();
builder.Services.AddTransient<PhysicalResourceMapper>();
builder.Services.AddScoped<IPhysicalResourceService, PhysicalResourceService>();

builder.Services.AddScoped<IResourceStatusHistoryRepository, ResourceStatusHistoryRepository>();

// User Management
builder.Services.AddScoped<IUserService, UserService>();

// Email Service
builder.Services.AddScoped<IEmailService, EmailService>();

// Visualization (3D Layout)
builder.Services.AddScoped<IVisualizationService, VisualizationService>();
builder.Services.AddScoped<DataModel.Repository.Visualization.ITextureRepository, DataModel.Repository.Visualization.TextureRepository>();
builder.Services.AddScoped<ITextureService, TextureService>();

// Privacy Policy (US 4.5.1)    
// builder.Services.AddScoped<IPrivacyPolicyRepository, PrivacyPolicyRepository>();
// builder.Services.AddScoped<IUserPolicyAcceptanceRepository, UserPolicyAcceptanceRepository>();
// builder.Services.AddScoped<IPrivacyPolicyService, PrivacyPolicyService>();

// Complementary Tasks - Moved to OEM Backend
// builder.Services.AddScoped<IComplementaryTaskRepository, ComplementaryTaskRepository>();
// builder.Services.AddScoped<IComplementaryTaskService, ComplementaryTaskService>();

// Complementary Task Categories (US 4.1.14) - Moved to OEM Backend
// builder.Services.AddScoped<IComplementaryTaskCategoryRepository, ComplementaryTaskCategoryRepository>();
// builder.Services.AddScoped<IComplementaryTaskCategoryFactory, ComplementaryTaskCategoryFactory>();
// builder.Services.AddScoped<IComplementaryTaskCategoryService, ComplementaryTaskCategoryService>();


// Authorization
builder.Services.AddScoped<IAuthorizationHandler, RoleAuthorizationHandler>();

// JWT
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    var keycloakConfig = builder.Configuration.GetSection("Keycloak");
    var authority = keycloakConfig["Authority"];
    var audience = keycloakConfig["Audience"];

    options.Authority = authority;
    options.Audience = audience;
    options.RequireHttpsMetadata = false;

    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidIssuer = authority,
        ValidAudiences = new[] { audience, "account" }
    };
});

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("RequireRole_ADMIN_TESTER",
        policy => policy.Requirements.Add(new RoleRequirement("ADMIN", "TESTER")));

    options.AddPolicy("RequireRole_ADMIN",
        policy => policy.Requirements.Add(new RoleRequirement("ADMIN")));
    
    options.AddPolicy("RequireRole_ADMIN_TESTER_LOGISTICS_OPERATOR",
        policy => policy.Requirements.Add(new RoleRequirement("ADMIN", "TESTER", "LOGISTICS_OPERATOR")));
    
    options.AddPolicy("RequireRole_ADMIN_TESTER_PORT_AUTHORITY_OFFICER",
        policy => policy.Requirements.Add(new RoleRequirement("ADMIN", "TESTER", "PORT_AUTHORITY_OFFICER")));

    options.AddPolicy("RequireRole_ADMIN_PORT_AUTHORITY_OFFICER",
        policy => policy.Requirements.Add(new RoleRequirement("ADMIN", "PORT_AUTHORITY_OFFICER")));

    options.AddPolicy("RequireRole_ADMIN_PORT_OPERATIONS_SUPERVISOR",
        policy => policy.Requirements.Add(new RoleRequirement("ADMIN", "PORT_OPERATIONS_SUPERVISOR")));
});

// ============================================
// CONFIGURAÇÃO CORS CORRIGIDA
// Permite o acesso específico do frontend e credenciais (necessário para o Token JWT)
// ============================================
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowSpecificOrigin", policy => // Novo nome de política
        policy.WithOrigins("https://vs1044.dei.isep.ipp.pt:2227", "http://localhost:4200")
              .AllowAnyMethod()
              .AllowAnyHeader()
              .AllowCredentials()); // <--- NECESSÁRIO PARA PEDIDOS AUTENTICADOS (JWT)
});


var app = builder.Build();

// ============================================
// Middleware pipeline
// ============================================

app.UseExceptionHandler(appErr =>
{
    appErr.Run(async ctx =>
    {
        var ex = ctx.Features.Get<IExceptionHandlerFeature>()?.Error;
        ctx.Response.ContentType = "application/json";

        var statusCode =
            ex is ArgumentException or ArgumentNullException or FormatException or InvalidOperationException
                ? StatusCodes.Status400BadRequest
            : ex is KeyNotFoundException
                ? StatusCodes.Status404NotFound
            : ex is DbUpdateConcurrencyException
                ? StatusCodes.Status404NotFound
            : ex is DbUpdateException
                ? StatusCodes.Status409Conflict
            : StatusCodes.Status500InternalServerError;

        ctx.Response.StatusCode = statusCode;
        await ctx.Response.WriteAsJsonAsync(new { error = ex?.Message });
    });
});

app.Use(async (HttpContext context, Func<Task> next) =>
{
    await next(); // Deixa o pedido ir aos controllers e voltar

    // Verifica o resultado final
    if (context.Response.StatusCode == StatusCodes.Status401Unauthorized)
    {
        Log.Warning("SECURITY AUDIT: Tentativa de acesso 401 (Não Autenticado) em: {Method} {Path}", 
            context.Request.Method, 
            context.Request.Path);
    }
    else if (context.Response.StatusCode == StatusCodes.Status403Forbidden)
    {
        // Tenta apanhar o user do token (se existir)
        var user = context.User.Identity?.Name ?? "User Desconhecido";
        var role = context.User.Claims.FirstOrDefault(c => c.Type == "realm_access" || c.Type == "role")?.Value ?? "N/A";
        
        Log.Warning("SECURITY AUDIT: Tentativa de acesso 403 (Proibido/Role Insuficiente). User: {User} | RoleInfo: {Role} | Target: {Method} {Path}",
            user,
            role,
            context.Request.Method,
            context.Request.Path);
    }
});

app.UseSwagger();
app.UseSwaggerUI();

app.UseHttpsRedirection();

// APLICAR A NOVA POLÍTICA DE CORS AQUI (antes de UseAuthentication)
app.UseCors("AllowSpecificOrigin"); 

app.UseAuthentication();
app.UseAuthorization();

// ============================================
// Database initialization (Migrations vs EnsureCreated)
// ============================================
using (var scope = app.Services.CreateScope())
{
    var ctx = scope.ServiceProvider.GetRequiredService<PiraeusPortContext>();
    var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();

    try
    {
        if (isIntegrationTest || ctx.Database.IsInMemory())
        {
            logger.LogInformation("IntegrationTest/InMemory detected. Using EnsureCreated().");
            ctx.Database.EnsureCreated();
        }
        else
        {
            if (ctx.Database.GetPendingMigrations().Any())
            {
                logger.LogInformation("Applying pending migrations...");
                await ctx.Database.MigrateAsync();
                logger.LogInformation("Migrations applied successfully");
            }
            else
            {
                logger.LogInformation("Database is up to date");
            }
        }
    }
    catch (Exception ex)
    {
        logger.LogError(ex, "Error initializing database");
    }

    // Seed for test environments
    if (isIntegrationTest || ctx.Database.IsInMemory())
    {
        if (!ctx.Qualifications.Any(q => q.Code == "QUA0000001"))
        {
            ctx.Qualifications.Add(new QualificationDataModel
            {
                Code = "QUA0000001",
                Name = "Heavy Equipment Operator"
            });
        }

        await ctx.SaveChangesAsync();
    }
}

// Controllers
app.MapControllers();
app.Run();

public partial class Program { }