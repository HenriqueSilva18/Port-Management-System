using System;
using System.Collections.Generic;
using System.Data.Common;
using System.Linq;
using DataModel.Repository;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

// DataModel
using DataModel.UnitOfWork;
using DataModel.Repository.HumanResource;
using DataModel.Repository.Qualification;
using DataModel.Repository.Resource; 

// Domain Interfaces
using Domain.IRepository.HumanResource;
using Domain.IRepository.Qualification;
using Domain.IRepository.Resource; 

// Application
using Application.Services.HumanResource;
using Application.Services.Resource; 

// Domain Factories
using Domain.Factory.HumanResource;
using Domain.Factory.Qualification;
using Domain.Factory.Resource; 

// DataModel Models
using DataModel.Model.Qualification;

namespace WebApi.IntegrationTests
{
    public class IntegrationTestsWebApplicationFactory<Program>
        : WebApplicationFactory<Program> where Program : class
    {
        private const string SeedQualificationCode = "OPE1234567";
        private const string SeedQualificationName = "Heavy Equipment Operator";

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            var configurationValues = new Dictionary<string, string>
            {
                { "IsIntegrationTest", "true" }
            };

            var configuration = new ConfigurationBuilder()
                .AddInMemoryCollection(configurationValues)
                .Build();

            builder.UseConfiguration(configuration);
            builder.ConfigureAppConfiguration(cfg =>
            {
                cfg.AddInMemoryCollection(configurationValues);
            });

            builder.ConfigureServices(services =>
            {
                // Remover DbContext/DbConnection reais
                var dbContextDescriptor = services.SingleOrDefault(
                    d => d.ServiceType == typeof(DbContextOptions<PiraeusPortContext>));
                if (dbContextDescriptor != null) services.Remove(dbContextDescriptor);

                var dbConnDescriptor = services.SingleOrDefault(d => d.ServiceType == typeof(DbConnection));
                if (dbConnDescriptor != null) services.Remove(dbConnDescriptor);

                // SQLite em memória
                services.AddSingleton<DbConnection>(_ =>
                {
                    var conn = new SqliteConnection("DataSource=:memory:");
                    conn.Open();
                    return conn;
                });

                services.AddDbContext<PiraeusPortContext>((sp, opt) =>
                {
                    var conn = sp.GetRequiredService<DbConnection>();
                    opt.UseSqlite(conn);
                });

                // Replace authentication with a test scheme that always succeeds
                // Remove JWT Bearer authentication services
                var jwtBearerDescriptors = services.Where(d => 
                    d.ServiceType == typeof(Microsoft.AspNetCore.Authentication.JwtBearer.JwtBearerHandler) ||
                    (d.ImplementationType != null && d.ImplementationType.Name.Contains("JwtBearer"))).ToList();
                foreach (var descriptor in jwtBearerDescriptors)
                {
                    services.Remove(descriptor);
                }

                // Post-configure authentication to use test scheme
                services.PostConfigure<Microsoft.AspNetCore.Authentication.AuthenticationOptions>(options =>
                {
                    options.DefaultAuthenticateScheme = "Test";
                    options.DefaultChallengeScheme = "Test";
                    options.DefaultScheme = "Test";
                });

                // Add test authentication scheme
                services.AddAuthentication("Test")
                    .AddScheme<AuthenticationSchemeOptions, TestAuthenticationHandler>(
                        "Test", options => { });

                // DI necessário para StaffMember feature
                services.AddScoped<IStaffMemberRepository, StaffMemberRepository>();
                services.AddScoped<IQualificationRepository, QualificationRepository>();
                services.AddScoped<IStaffMemberFactory, StaffMemberFactory>();
                services.AddScoped<IQualificationFactory, QualificationFactory>();
                services.AddScoped<IStaffMemberService, StaffMemberService>();

                // DI necessário para PhysicalResource feature
                services.AddScoped<IPhysicalResourceRepository, PhysicalResourceRepository>();
                services.AddScoped<IResourceStatusHistoryRepository, ResourceStatusHistoryRepository>();
                services.AddScoped<IPhysicalResourceFactory, PhysicalResourceFactory>();
                services.AddScoped<IPhysicalResourceService, PhysicalResourceService>();

                services.AddScoped<IUnitOfWork, UnitOfWork>();
            });

            builder.UseEnvironment("Development");
        }

        protected override IHost CreateHost(IHostBuilder builder)
        {
            var host = base.CreateHost(builder);

            using var scope = host.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<PiraeusPortContext>();

            // criar schema
            db.Database.EnsureCreated();

            // SEED: apenas a Qualification exigida pelos testes
            if (!db.Qualifications.Any(q => q.Code == SeedQualificationCode))
            {
                db.Qualifications.Add(new QualificationDataModel
                {
                    Code = SeedQualificationCode,
                    Name = SeedQualificationName
                });
                db.SaveChanges();
            }

            return host;
        }
    }
}