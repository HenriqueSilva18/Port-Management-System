using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Diagnostics;

using Application.Services;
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
using WebApi.Authorization;
using DataModel.Repository;
using DataModel.Model.User;
using DataModel.Repository.Dock;
using DataModel.Repository.StorageArea;
using DataModel.Repository.Vessel;
using DataModel.Repository.ShippingAgent;
using DataModel.Repository.CargoManifest;
using DataModel.Repository.VisitNotification;
using DataModel.Repository.HumanResource;
using DataModel.Repository.Qualification;

using DataModel.Mapper;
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
using DataModel.Repository.Resource;
using Domain.Factory;
using Domain.Factory.Dock;
using Domain.Factory.Vessel;
using Domain.Factory.StorageArea;
using Domain.Factory.ShippingAgent;
using Domain.Factory.CargoManifest;
using Domain.Factory.VisitNotification;
using Domain.Factory.HumanResource;
using Domain.Factory.Qualification;
using Domain.Factory.Resource;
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

using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// ============================================
// MVC + Swagger
// ============================================
// SUPRESSÕES CRÍTICAS: impedem o [ApiController] de devolver ProblemDetails e 400 automáticos
builder.Services.AddControllers()
    .ConfigureApiBehaviorOptions(options =>
    {
        options.SuppressModelStateInvalidFilter = true; // deixa o controller/service decidir quando devolver 400
        options.SuppressMapClientErrors = true;         // evita ProblemDetails automático em 4xx
    });

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// ============================================
// Base de Dados
// ============================================
var isIntegrationTest = builder.Configuration.GetValue<bool?>("IsIntegrationTest") ?? false;
var connectionString = builder.Configuration.GetConnectionString("PiraeusPortDatabase");

// Regra:
// - Se IsIntegrationTest -> InMemory
// - Caso contrário, se existir conn string -> MySQL
// - Caso contrário -> InMemory (fallback dev)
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

// Satisfazer construtores que pedem DbContext base
builder.Services.AddScoped<DbContext>(sp => sp.GetRequiredService<PiraeusPortContext>());

// ============================================
// Unit of Work / Repositórios / Mappers / Factories / Services
// ============================================

// Genérico / UoW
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

// ShippingAgent: Representative
builder.Services.AddScoped<IRepresentativeRepository, RepresentativeRepository>();
builder.Services.AddScoped<IRepresentativeFactory, RepresentativeFactory>();
builder.Services.AddTransient<RepresentativeMapper>();
builder.Services.AddScoped<IRepresentativeService, RepresentativeService>();

// ShippingAgent: Organization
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

// Qualification
builder.Services.AddScoped<IQualificationRepository, QualificationRepository>();
builder.Services.AddScoped<IQualificationFactory, QualificationFactory>();
builder.Services.AddTransient<QualificationMapper>();
builder.Services.AddScoped<IQualificationService, QualificationService>();

// HumanResource: StaffMember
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

// User Management
builder.Services.AddScoped<IUserService, UserService>();

// Authorization Handler
builder.Services.AddScoped<IAuthorizationHandler, RoleAuthorizationHandler>();

builder.Services.AddAuthentication(options =>
    {
        // Define o esquema padrão
        options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultScheme = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        // Usamos 'builder.Configuration' em vez de 'Configuration'
        var keycloakConfig = builder.Configuration.GetSection("Keycloak"); 
        var authority = keycloakConfig["Authority"];
        var audience = keycloakConfig["Audience"];

        Console.WriteLine($"Keycloak Authority: {authority}");
        Console.WriteLine($"Keycloak Audience: {audience}");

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

        // Eventos de log
        options.Events = new JwtBearerEvents
        {
            OnAuthenticationFailed = context =>
            {
                Console.WriteLine($"Auth failed: {context.Exception.Message}");
                Console.WriteLine($"Exception details: {context.Exception}");
                return Task.CompletedTask;
            },
            OnTokenValidated = context =>
            {
                Console.WriteLine("Token validated successfully");
                var claims = context.Principal?.Claims.Select(c => $"{c.Type}={c.Value}");
                Console.WriteLine($"Token claims: {string.Join("; ", claims ?? Array.Empty<string>())}");
                return Task.CompletedTask;
            },
            OnMessageReceived = context =>
            {
                var token = context.Request.Headers["Authorization"].FirstOrDefault();
                Console.WriteLine($"Authorization header received: {(string.IsNullOrEmpty(token) ? "NONE" : "Present")}");
                return Task.CompletedTask;
            }
        };
    });

// Adicionar serviços de Autorização
builder.Services.AddAuthorization(options =>
{
    // Define policies for different role combinations
    options.AddPolicy("RequireRole_ADMIN_TESTER", policy =>
        policy.Requirements.Add(new RoleRequirement("ADMIN", "TESTER")));
    
    options.AddPolicy("RequireRole_ADMIN", policy =>
        policy.Requirements.Add(new RoleRequirement("ADMIN")));
});


builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin()
            .AllowAnyMethod()
            .AllowAnyHeader();
    });
});


var app = builder.Build();

// ============================================
// PIPELINE DE MIDDLEWARE (ORDEM CORRIGIDA)
// ============================================

// 1. Exception Handler Global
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

        // Corpo simples com a mensagem (sem ProblemDetails)
        await ctx.Response.WriteAsJsonAsync(new { error = ex?.Message });
    });
});

// 2. Swagger (Apenas em desenvolvimento)
if (/* app.Environment.IsDevelopment() */ true)
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// 3. Redirecionamento HTTPS
app.UseHttpsRedirection();

// 4. CORS (Tem de vir antes de Authentication/Authorization)
app.UseCors("AllowAll");

// 5. Autenticação (Tenta validar o token e preencher o User.ClaimsPrincipal)
app.UseAuthentication();

// 6. Autorização (Verifica se o utilizador tem acesso)
app.UseAuthorization();


// ============================================
// Apply pending migrations automatically
// ============================================
using (var scope = app.Services.CreateScope())
{
    var ctx = scope.ServiceProvider.GetRequiredService<PiraeusPortContext>();
    var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();

    try
    {
        // Apply any pending migrations to the database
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
    catch (Exception ex)
    {
        logger.LogError(ex, "Error applying migrations");
    }

    // Seed mínimo para testes (apenas quando InMemory)
    if (ctx.Database.IsInMemory())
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

// 7. Mapeia os controladores
app.MapControllers();

// 8. Inicia a aplicação
app.Run();

public partial class Program { }