using System;
using System.Collections.Generic;
using System.Data.Common;
using System.Linq;
using DataModel.Repository;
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
using Domain.IRepository.PrivacyPolicy;
using DataModel.Repository.PrivacyPolicy;
using Application.Services.PrivacyPolicy;


namespace WebApi.IntegrationTests
{
    public class IntegrationTestsWebApplicationFactory<Program>
        : WebApplicationFactory<Program> where Program : class
    {
        private const string SeedQualificationCode = "QUA0000001";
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

                // Privacy Policy (US 4.5.1)
                services.AddScoped<IPrivacyPolicyRepository, PrivacyPolicyRepository>();
                services.AddScoped<IUserPolicyAcceptanceRepository, UserPolicyAcceptanceRepository>();
                services.AddScoped<IPrivacyPolicyService, PrivacyPolicyService>();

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